import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { compareSemver, decideOta, nativeLineMatches, parseSemver, validateManifest } from "../../app/src/native/ota-core";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

const good = {
  version: "1.3.0-ota.1",
  url: "https://jobsiteyard.com/ota/bundles/jobsiteyard-1.3.0-ota.1.zip",
  checksum: sha("bundle"),
  minNativeVersion: "1.3.0",
  nativeVersion: "1.3",
};

const device = { nativeVersion: "1.3.0", currentBundleVersion: "1.3.0" };

describe("semver", () => {
  it("parses and orders releases and prereleases", () => {
    expect(parseSemver("1.3.0")).toEqual({ major: 1, minor: 3, patch: 0, pre: [] });
    expect(parseSemver("1.3")).toBeNull();
    expect(compareSemver("1.3.0-ota.1", "1.3.0")).toBeGreaterThan(0);
    expect(compareSemver("1.3.0-ota.2", "1.3.0-ota.1")).toBeGreaterThan(0);
    expect(compareSemver("1.3.0-ota.10", "1.3.0-ota.9")).toBeGreaterThan(0);
    expect(compareSemver("1.3.1", "1.3.0-ota.9")).toBeGreaterThan(0);
    expect(compareSemver("1.2.3", "1.3.0")).toBeLessThan(0);
    expect(compareSemver("1.3.0", "1.3.0")).toBe(0);
  });
});

describe("manifest validation", () => {
  it("accepts a well-formed manifest", () => {
    expect(validateManifest(good).ok).toBe(true);
  });
  it.each([
    ["missing checksum", { ...good, checksum: undefined }],
    ["short checksum", { ...good, checksum: "abc" }],
    ["http url", { ...good, url: "http://jobsiteyard.com/ota/bundles/x.zip" }],
    ["foreign host", { ...good, url: "https://evil.example.com/ota/bundles/x.zip" }],
    ["not a zip", { ...good, url: "https://jobsiteyard.com/ota/bundles/x.js" }],
    ["bad version", { ...good, version: "latest" }],
    ["missing minNativeVersion", { ...good, minNativeVersion: undefined }],
    ["missing nativeVersion", { ...good, nativeVersion: undefined }],
    ["disabled", { ...good, enabled: false }],
    ["not an object", "nope"],
  ])("rejects %s", (_name, m) => {
    expect(validateManifest(m).ok).toBe(false);
    expect(decideOta(m, device).apply).toBe(false);
  });
});

describe("native version gating", () => {
  it("matches a major.minor line", () => {
    expect(nativeLineMatches("1.3.0", "1.3")).toBe(true);
    expect(nativeLineMatches("1.3.4", "1.3")).toBe(true);
    expect(nativeLineMatches("1.4.0", "1.3")).toBe(false);
    expect(nativeLineMatches("1.2.9", "1.3")).toBe(false);
  });
  it("matches an exact native version when given three parts", () => {
    expect(nativeLineMatches("1.3.0", "1.3.0")).toBe(true);
    expect(nativeLineMatches("1.3.1", "1.3.0")).toBe(false);
  });
  it("refuses native builds older than minNativeVersion", () => {
    const d = decideOta({ ...good, minNativeVersion: "1.3.1", nativeVersion: "1.3" }, { nativeVersion: "1.3.0", currentBundleVersion: "1.3.0" });
    expect(d.apply).toBe(false);
  });
  it("refuses bundles built for a different native line", () => {
    expect(decideOta({ ...good, nativeVersion: "1.4", minNativeVersion: "1.3.0", version: "1.4.0-ota.1" }, device).apply).toBe(false);
    expect(decideOta(good, { nativeVersion: "1.2.3", currentBundleVersion: "1.2.3" }).apply).toBe(false);
  });
  it("refuses blocked native versions", () => {
    expect(decideOta({ ...good, blockedNativeVersions: ["1.3.0"] }, device).apply).toBe(false);
  });
  it("refuses a bundle older than the native version", () => {
    expect(decideOta({ ...good, version: "1.2.9" }, device).apply).toBe(false);
  });
});

describe("update decision", () => {
  it("applies a newer bundle for the same native line", () => {
    const d = decideOta(good, device);
    expect(d.apply).toBe(true);
  });
  it("does nothing when already on that bundle", () => {
    expect(decideOta(good, { ...device, currentBundleVersion: "1.3.0-ota.1" }).apply).toBe(false);
  });
  it("does not downgrade to an older OTA bundle", () => {
    expect(decideOta(good, { ...device, currentBundleVersion: "1.3.0-ota.2" }).apply).toBe(false);
  });
  it("does not re-download a bundle already queued for next launch", () => {
    expect(decideOta(good, { ...device, nextBundleVersion: "1.3.0-ota.1" }).apply).toBe(false);
  });
  it("never retries a bundle that failed and was rolled back", () => {
    expect(decideOta(good, { ...device, failedVersions: ["1.3.0-ota.1"] }).apply).toBe(false);
  });
  it("applies a newer OTA bundle on top of an older OTA bundle", () => {
    expect(decideOta({ ...good, version: "1.3.0-ota.2" }, { ...device, currentBundleVersion: "1.3.0-ota.1" }).apply).toBe(true);
  });
});

describe("checksum", () => {
  it("manifest checksum is the SHA-256 of the zip bytes, which the native plugin compares", () => {
    const bytes = Buffer.from("zip-bytes");
    const manifest = { ...good, checksum: createHash("sha256").update(bytes).digest("hex") };
    const v = validateManifest(manifest);
    expect(v.ok).toBe(true);
    const downloaded = createHash("sha256").update(bytes).digest("hex");
    const tampered = createHash("sha256").update(Buffer.from("zip-bytez")).digest("hex");
    expect(downloaded === manifest.checksum).toBe(true);
    expect(tampered === manifest.checksum).toBe(false);
  });
});

it("rejects paths escaping the OTA directory", () => {
  expect(validateManifest({ ...good, url: "https://jobsiteyard.com/ota/../other.zip" }).ok).toBe(false);
});
