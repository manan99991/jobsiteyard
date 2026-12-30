/**
 * Over-the-air (OTA) web-bundle updates, self-hosted.
 *
 * The native side is @capgo/capacitor-updater in manual mode (autoUpdate: false), so the plugin
 * never contacts Capgo's cloud. This module decides, in plain TypeScript, whether a bundle
 * described by https://jobsiteyard.com/ota/manifest.json may be installed, then asks the plugin to
 * download it (the plugin verifies the SHA-256 checksum), and queues it with next() so it is
 * applied the next time the app goes to the background or is relaunched. If a new bundle fails to
 * call notifyAppReady() within appReadyTimeout, the plugin rolls back automatically.
 *
 * Only interpreted web code (JS/HTML/CSS/assets) is ever replaced. Native code, permissions and the
 * app's purpose never change through OTA.
 */

export const OTA_MANIFEST_URL = "https://jobsiteyard.com/ota/manifest.json";

export interface OtaManifest {
  /** Bundle version, e.g. "1.3.0-ota.1". Must be semver. */
  version: string;
  /** Absolute https URL of the zip (index.html at the zip root). */
  url: string;
  /** Lowercase hex SHA-256 of the zip file. */
  checksum: string;
  /** Lowest native app version (versionName / MARKETING_VERSION) that may install this bundle. */
  minNativeVersion: string;
  /**
   * Native versions this bundle was built for, as "major.minor" (e.g. "1.3") or exact "major.minor.patch".
   * A bundle only applies to a native build of the same line, so a bundle built against newer native
   * plugins is never installed on an older binary.
   */
  nativeVersion: string;
  /** Optional list of native versions to exclude. */
  blockedNativeVersions?: string[];
  /** Optional free-text note, ignored by the app. */
  notes?: string;
}

export interface SemVer {
  major: number;
  minor: number;
  patch: number;
  pre: (string | number)[];
}

const SEMVER = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export function parseSemver(v: unknown): SemVer | null {
  if (typeof v !== "string") return null;
  const m = SEMVER.exec(v.trim());
  if (!m) return null;
  const pre = m[4] ? m[4].split(".").map((p) => (/^\d+$/.test(p) ? Number(p) : p)) : [];
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre };
}

/** JobsiteYard version precedence (see note inside). Returns <0, 0, >0. Unparseable versions sort lowest. */
export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return pa ? 1 : pb ? -1 : 0;
  for (const k of ["major", "minor", "patch"] as const) {
    if (pa[k] !== pb[k]) return pa[k] - pb[k];
  }
  // JobsiteYard OTA scheme: a suffix such as -ota.1 marks an OTA bundle built on top of that
  // release, so 1.3.0 < 1.3.0-ota.1 < 1.3.0-ota.2 < 1.3.1 (the reverse of plain semver prereleases).
  if (pa.pre.length === 0 && pb.pre.length === 0) return 0;
  if (pa.pre.length === 0) return -1;
  if (pb.pre.length === 0) return 1;
  const n = Math.max(pa.pre.length, pb.pre.length);
  for (let i = 0; i < n; i++) {
    const x = pa.pre[i];
    const y = pb.pre[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    if (x === y) continue;
    const xn = typeof x === "number";
    const yn = typeof y === "number";
    if (xn && yn) return (x as number) - (y as number);
    if (xn) return -1;
    if (yn) return 1;
    return (x as string) < (y as string) ? -1 : 1;
  }
  return 0;
}

export type ManifestCheck = { ok: true; manifest: OtaManifest } | { ok: false; reason: string };

/** Validate the manifest shape. Anything unexpected is rejected (fail closed). */
export function validateManifest(raw: unknown): ManifestCheck {
  if (!raw || typeof raw !== "object") return { ok: false, reason: "manifest is not an object" };
  const m = raw as Record<string, unknown>;
  if (m.enabled === false) return { ok: false, reason: "OTA disabled in manifest" };
  for (const k of ["version", "url", "checksum", "minNativeVersion", "nativeVersion"] as const) {
    if (typeof m[k] !== "string" || !(m[k] as string).trim()) return { ok: false, reason: `manifest.${k} missing` };
  }
  const version = (m.version as string).trim();
  const minNativeVersion = (m.minNativeVersion as string).trim();
  const nativeVersion = (m.nativeVersion as string).trim();
  if (!parseSemver(version)) return { ok: false, reason: "manifest.version is not semver" };
  if (!parseSemver(minNativeVersion)) return { ok: false, reason: "manifest.minNativeVersion is not semver" };
  if (!/^\d+\.\d+(\.\d+)?$/.test(nativeVersion)) return { ok: false, reason: "manifest.nativeVersion must be major.minor or major.minor.patch" };
  const url = (m.url as string).trim();
  if (url.split("/").some(part => part === "." || part === "..") || !/^https:\/\/jobsiteyard\.com\/ota\/[A-Za-z0-9._/-]+\.zip$/.test(url)) return { ok: false, reason: "manifest.url must be an https zip under jobsiteyard.com/ota/" };
  const checksum = (m.checksum as string).trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(checksum)) return { ok: false, reason: "manifest.checksum must be a SHA-256 hex digest" };
  const blocked = Array.isArray(m.blockedNativeVersions) ? (m.blockedNativeVersions as unknown[]).filter((x): x is string => typeof x === "string") : undefined;
  return {
    ok: true,
    manifest: { version, url, checksum, minNativeVersion, nativeVersion, blockedNativeVersions: blocked, notes: typeof m.notes === "string" ? m.notes : undefined },
  };
}

/** True when the installed native version belongs to the manifest's native line. */
export function nativeLineMatches(installedNative: string, target: string): boolean {
  const a = parseSemver(installedNative);
  if (!a) return false;
  const parts = target.split(".").map(Number);
  if (parts.length === 2) return a.major === parts[0] && a.minor === parts[1];
  if (parts.length === 3) return a.major === parts[0] && a.minor === parts[1] && a.patch === parts[2];
  return false;
}

export interface DeviceState {
  /** Native binary version, e.g. "1.3.0". */
  nativeVersion: string;
  /** Version of the bundle currently running ("builtin" reports the native version). */
  currentBundleVersion: string;
  /** Version already queued for the next launch, if any. */
  nextBundleVersion?: string | null;
  /** Versions of bundles that previously failed (rolled back); never retried. */
  failedVersions?: string[];
}

export type OtaDecision = { apply: true; manifest: OtaManifest } | { apply: false; reason: string };

/** Pure decision: should this device download and queue the manifest's bundle? */
export function decideOta(rawManifest: unknown, state: DeviceState): OtaDecision {
  const check = validateManifest(rawManifest);
  if (!check.ok) return { apply: false, reason: check.reason };
  const m = check.manifest;
  if (!parseSemver(state.nativeVersion)) return { apply: false, reason: "native version unknown" };
  if (compareSemver(state.nativeVersion, m.minNativeVersion) < 0) {
    return { apply: false, reason: `native ${state.nativeVersion} is below minNativeVersion ${m.minNativeVersion}` };
  }
  if (!nativeLineMatches(state.nativeVersion, m.nativeVersion)) {
    return { apply: false, reason: `bundle is for native ${m.nativeVersion}, device runs native ${state.nativeVersion}` };
  }
  if (m.blockedNativeVersions?.includes(state.nativeVersion)) return { apply: false, reason: "native version blocked" };
  // The bundle must not be older than the native binary it runs on.
  if (compareSemver(m.version, state.nativeVersion) < 0) return { apply: false, reason: "bundle older than native version" };
  const current = state.currentBundleVersion || state.nativeVersion;
  if (compareSemver(m.version, current) <= 0) return { apply: false, reason: `already on ${current}` };
  if (state.nextBundleVersion && compareSemver(m.version, state.nextBundleVersion) <= 0) {
    return { apply: false, reason: `${state.nextBundleVersion} already queued` };
  }
  if (state.failedVersions?.includes(m.version)) return { apply: false, reason: `${m.version} failed before` };
  return { apply: true, manifest: m };
}
