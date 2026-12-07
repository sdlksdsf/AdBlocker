"""Offline secret scan of source, reachable history, dist and release ZIPs.
Install: python -m pip install detect-secrets==1.5.0
Run after npm run build. Reports locations/types only, never secret values.
"""
import hashlib
import io
import json
import re
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]

def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)

# The one reviewed exception is a public, pinned upstream filter-source commit.
# It is not an authentication token. Never blanket-ignore a path or secret type.
PUBLIC_FILTER_COMMIT = "6f9cfb93d0d1253846d3e2a05aa1200b88448302"
ALLOWED = {hashlib.sha1(PUBLIC_FILTER_COMMIT.encode()).hexdigest()}

counts = {"working_text_files": 0, "historical_text_blobs": 0, "artifact_text_files": 0}
with tempfile.TemporaryDirectory(prefix="hush-secret-scan-") as temporary:
    stage = Path(temporary)
    origins = {}

    def add(data, origin, category):
        if b"\0" in data:
            return  # binary assets; ZIP entries are unpacked separately below
        try:
            data.decode("utf-8")
        except UnicodeDecodeError:
            return
        name = f"input-{len(origins):06}" + (Path(origin).suffix or ".txt")
        (stage / name).write_bytes(data)
        origins[name] = origin
        counts[category] += 1

    def archive(data, origin, depth=0):
        if depth > 3:
            raise RuntimeError("Unexpected nested release archive")
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            for info in z.infolist():
                if info.is_dir():
                    continue
                content = z.read(info)
                label = origin + "!" + info.filename
                if info.filename.endswith(".zip"):
                    archive(content, label, depth + 1)
                else:
                    add(content, label, "artifact_text_files")

    # Include untracked source, but respect ignore rules for credentials/caches.
    paths = git("ls-files", "--cached", "--others", "--exclude-standard", "-z").decode().split("\0")
    for name in sorted(set(filter(None, paths))):
        path = ROOT / name
        if path.is_file() and not path.is_symlink():
            add(path.read_bytes(), name, "working_text_files")

    # Each reachable historical object is scanned once, including deleted files.
    for entry in git("rev-list", "--objects", "--all").decode().splitlines():
        oid, _, name = entry.partition(" ")
        if git("cat-file", "-t", oid).strip() != b"blob":
            continue
        data = git("cat-file", "blob", oid)
        if name.endswith(".zip"):
            archive(data, f"history:{oid}:{name}")
        else:
            add(data, f"history:{oid}:{name}", "historical_text_blobs")

    manifest = json.loads((ROOT / "extension/manifest.json").read_text())
    upload = ROOT / f"public/downloads/hush-{manifest['version']}.zip"
    if not upload.exists() or not (ROOT / "dist/index.html").exists():
        raise RuntimeError("Run npm run build before the secret scan")
    for package in sorted((ROOT / "public/downloads").glob("*.zip")):
        archive(package.read_bytes(), str(package.relative_to(ROOT)))
    for path in sorted((ROOT / "dist").rglob("*")):
        if path.is_file():
            if path.suffix == ".zip":
                archive(path.read_bytes(), str(path.relative_to(ROOT)))
            else:
                add(path.read_bytes(), str(path.relative_to(ROOT)), "artifact_text_files")

    # Explicit --no-verify: candidate credentials never leave this process.
    (stage / "scanner-canary.txt").write_text("-----BEGIN " + "RSA PRIVATE KEY-----\n")
    result = subprocess.run(
        [sys.executable, "-m", "detect_secrets", "scan", "--all-files", "--no-verify", "."],
        cwd=stage, check=True, capture_output=True, text=True,
    )
    report = json.loads(result.stdout)
    canary = report["results"].pop("scanner-canary.txt", [])
    if not any(m["type"] == "Private Key" for m in canary):
        raise RuntimeError("Scanner self-test failed; do not trust an empty scan")
    findings = []
    reviewed = 0
    integrity_matches = 0
    bundle_matches = 0
    for filename, matches in report["results"].items():
        for match in matches:
            origin = origins.get(Path(filename).name, "unknown")
            line = (stage / Path(filename).name).read_text().splitlines()[match["line_number"] - 1]
            if (origin.endswith("package-lock.json")
                and match["type"] == "Base64 High Entropy String"
                and re.fullmatch(r'\s*"integrity": "sha512-[A-Za-z0-9+/]{86}==",?\s*', line)):
                integrity_matches += 1
                continue
            # Reviewed false positive: the detector greedily matches 118621
            # characters of bundled React code after its password input keyword.
            # Exact finding digest only; a changed bundle requires fresh review.
            if (origin.startswith("dist/assets/") and match["type"] == "Secret Keyword"
                and match["hashed_secret"] == "a34ae19125145722576fa58cfec2834828ee2748"):  # pragma: allowlist secret -- detector finding digest, not a credential
                bundle_matches += 1
                continue
            if match["hashed_secret"] in ALLOWED and match["type"] == "Hex High Entropy String":
                reviewed += 1
                continue
            findings.append({"location": origins.get(Path(filename).name, "unknown"),
                             "line": match["line_number"], "type": match["type"]})
    summary = {"tool": "detect-secrets 1.5.0", "network_verification": False,
               "counts": counts, "reviewed_public_commit_matches": reviewed,
               "reviewed_npm_integrity_matches": integrity_matches,
               "reviewed_react_bundle_matches": bundle_matches,
               "self_test": "passed",
               "unresolved_findings": findings,
               "upload_sha256": hashlib.sha256(upload.read_bytes()).hexdigest()}
    print(json.dumps(summary, indent=2))
    sys.exit(1 if findings else 0)
