"""Pack the committed public site for Cloudflare Pages. No network or secrets."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import tarfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
def git(*args):
    return subprocess.check_output(["git", "-C", ROOT, *args])

revision = git("rev-parse", "HEAD").decode().strip()
expected = {name: sha for sha, name in (line.split(" *public/") for line in
            git("show", revision + ":SHA256SUMS").decode().splitlines())}
with tarfile.open(fileobj=io.BytesIO(git("archive", "--format=tar", revision, "public/"))) as tar:
    files = {f.name.removeprefix("public/"): tar.extractfile(f).read() for f in tar if f.isfile()}
if {k: hashlib.sha256(v).hexdigest() for k,v in files.items()} != expected:
    raise ValueError("Manifest mismatch")
video = "/assets/teaser/pyhare_tr01_r4_720p.mp4"
if expected[video[1:]] != "41e1f4bef66481b0b7b1789a8eef9e068e7c783b631c111dbddb6d60801259b0":
    raise ValueError("Review worker and approved video")
js = files["analytics.js"]
for old, new in [(b"https://brunowsus.github.io", b"https://correntinotrucho.pages.dev"),
                 (b'"/correntinotrucho/"', b'"/"'),
                 (b"52c3bf8145274c79ad35412d83fc0b8f", b"ce30daf41022408b9ba7a657c94882df")]:
    if js.count(old) != 1:
        raise ValueError("Review public Web Analytics configuration")
    js = js.replace(old, new)
files["analytics.js"] = js
files["robots.txt"] = b"User-agent: *\nAllow: /\nSitemap: https://correntinotrucho.pages.dev/sitemap.xml\n"
files["_worker.js"] = git("show", revision + ":deploy/range-worker.mjs")
files["_routes.json"] = json.dumps({"version":1, "include":[video], "exclude":[]}).encode()
files["_headers"] = b"""/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Content-Security-Policy: frame-ancestors 'none'
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Referrer-Policy: strict-origin-when-cross-origin
/assets/*
  Cache-Control: public, max-age=3600, must-revalidate
"""
if len(files) > 1000 or max(map(len,files.values())) > 25*1024*1024:
    raise ValueError("Check Direct Upload limits")
with zipfile.ZipFile(ROOT / "correntinotrucho.zip", "w") as archive:
    for name, data in sorted(files.items()):
        archive.writestr(zipfile.ZipInfo(name), data, zipfile.ZIP_DEFLATED)
print(revision, len(files), "files")
