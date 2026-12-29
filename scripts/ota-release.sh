#!/usr/bin/env bash
# Build and publish an over-the-air (OTA) web-bundle update for the JobsiteYard apps.
#
#   scripts/ota-release.sh <bundle-version> [options]
#
#   <bundle-version>        e.g. 1.3.0-ota.1 (semver; must be newer than what devices run)
#   --native <x.y[.z]>      native line the bundle is built for (default: major.minor of package.json version)
#   --min-native <x.y.z>    lowest native version allowed to install it (default: <native line>.0)
#   --notes "text"          optional note stored in the manifest
#   --publish               commit docs/ota and push to main (GitHub Pages serves it at jobsiteyard.com/ota/)
#   --allow-dirty           allow publishing with other uncommitted changes present
#
# --publish only works on main (after the change is merged), and refuses if anything else is uncommitted.
#
# Output: docs/ota/bundles/jobsiteyard-<version>.zip and docs/ota/manifest.json
set -euo pipefail
cd "$(dirname "$0")/.."

VERSION="${1:-}"
if [[ -z "$VERSION" || "$VERSION" == --* ]]; then
  sed -n '2,15p' "$0"; exit 1
fi
shift
PKG_VERSION=$(node -p "require('./package.json').version")
NATIVE="${PKG_VERSION%.*}"
MIN_NATIVE=""
NOTES=""
PUBLISH=0
ALLOW_DIRTY=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --native) NATIVE="$2"; shift 2 ;;
    --min-native) MIN_NATIVE="$2"; shift 2 ;;
    --notes) NOTES="$2"; shift 2 ;;
    --publish) PUBLISH=1; shift ;;
    --allow-dirty) ALLOW_DIRTY=1; shift ;;
    *) echo "Unknown option: $1" >&2; exit 1 ;;
  esac
done
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]] || { echo "Bundle version must be semver, e.g. 1.3.0-ota.1" >&2; exit 1; }
[[ "$NATIVE" =~ ^[0-9]+\.[0-9]+(\.[0-9]+)?$ ]] || { echo "--native must be x.y or x.y.z" >&2; exit 1; }
if [[ -z "$MIN_NATIVE" ]]; then
  if [[ "$NATIVE" =~ ^[0-9]+\.[0-9]+$ ]]; then MIN_NATIVE="$NATIVE.0"; else MIN_NATIVE="$NATIVE"; fi
fi

# The bundle reports its own version in Settings, so keep APP_VERSION in sync with the bundle version.
APP_VERSION_IN_SRC=$(sed -n 's/.*APP_VERSION = "\([^"]*\)".*/\1/p' app/src/native/bridge.ts)
if [[ "$APP_VERSION_IN_SRC" != "$VERSION" ]]; then
  echo "Note: app/src/native/bridge.ts APP_VERSION is '$APP_VERSION_IN_SRC', bundle version is '$VERSION'."
  echo "      Settings will show '$APP_VERSION_IN_SRC'. Set APP_VERSION to '$VERSION' if you want it displayed."
fi

echo "==> Typecheck and unit tests"
npm run typecheck
npm run test:unit

echo "==> Build web bundle"
npm run build:app
test -f app-dist/index.html

mkdir -p docs/ota/bundles
ZIP="docs/ota/bundles/jobsiteyard-$VERSION.zip"
rm -f "$ZIP"
echo "==> Zip app-dist -> $ZIP"
python3 - "$ZIP" <<'PY'
import os, sys, zipfile
out = sys.argv[1]
root = "app-dist"
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith("."))
        for name in sorted(filenames):
            if name.startswith("."):
                continue
            full = os.path.join(dirpath, name)
            arc = os.path.relpath(full, root)
            info = zipfile.ZipInfo(arc, date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(full, "rb") as f:
                z.writestr(info, f.read())
PY
python3 -c "import sys,zipfile; sys.exit(0 if 'index.html' in zipfile.ZipFile(sys.argv[1]).namelist() else 1)" "$ZIP" || { echo "index.html missing at zip root" >&2; exit 1; }
CHECKSUM=$(sha256sum "$ZIP" | cut -d' ' -f1)
SIZE=$(stat -c%s "$ZIP")

echo "==> Write docs/ota/manifest.json"
python3 - "$VERSION" "$ZIP" "$CHECKSUM" "$MIN_NATIVE" "$NATIVE" "$NOTES" "$SIZE" <<'PY'
import json, sys, datetime
version, zip_path, checksum, min_native, native, notes, size = sys.argv[1:8]
manifest = {
    "version": version,
    "url": "https://jobsiteyard.com/ota/" + zip_path.split("docs/ota/", 1)[1],
    "checksum": checksum,
    "minNativeVersion": min_native,
    "nativeVersion": native,
    "size": int(size),
    "publishedAt": datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z"),
}
if notes:
    manifest["notes"] = notes
with open("docs/ota/manifest.json", "w") as f:
    json.dump(manifest, f, indent=2)
    f.write("\n")
print(json.dumps(manifest, indent=2))
PY

if [[ "$PUBLISH" == 1 ]]; then
  if [[ "$ALLOW_DIRTY" != 1 ]] && [[ -n "$(git status --porcelain -- . ':!docs/ota')" ]]; then
    echo "Uncommitted changes outside docs/ota; commit them first or pass --allow-dirty." >&2
    git status --short
    exit 1
  fi
  BRANCH=$(git rev-parse --abbrev-ref HEAD)
  if [[ "$BRANCH" != "main" ]]; then
    echo "OTA releases are published from main. Current branch: $BRANCH. Merge first, then run this on main." >&2
    exit 1
  fi
  git add docs/ota
  git commit -m "OTA: publish bundle $VERSION for native $NATIVE" -- docs/ota
  git push origin main
  echo "==> Published. GitHub Pages usually updates within a minute or two; verify with:"
  echo "    curl -s 'https://jobsiteyard.com/ota/manifest.json?t='\$(date +%s)"
else
  echo "==> Not published. Re-run with --publish, or commit docs/ota and push to main."
fi
