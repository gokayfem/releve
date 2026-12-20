"""Fetch the original 2K maps once, with an offline override for Caldera users."""

import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import zipfile

URL = "https://github.com/gokayfem/releve/releases/download/v1.0.0/Releve-Materials.zip"
DIGEST = "309c0f2f3095a5b8da71114fc9364d624bdd9ba3df832b05780676ce1b591415"
archive = Path("cache/Releve-Materials.zip")
channels = ("BaseColor", "Roughness", "Height", "Normal", "Metallic", "AO")
slugs = [s["slug"] for s in json.loads(Path("src/palette.json").read_text())]
required = [Path("materials", slug, c + ".png") for slug in slugs for c in channels]


def ensure_maps():
    if all(p.is_file() and p.stat().st_size for p in required):
        print("Using local Caldera maps.")
        return
    archive.parent.mkdir(exist_ok=True)
    if not archive.is_file():
        print("Downloading ten Caldera surfaces (320 MB).", flush=True)
        partial = archive.with_suffix(".part")
        subprocess.run(
            [
                "curl",
                "--fail",
                "--location",
                "--show-error",
                "--retry",
                "2",
                "--proto",
                "=https",
                URL,
                "-o",
                str(partial),
            ],
            check=True,
        )
        partial.replace(archive)
    with archive.open("rb") as src:
        if hashlib.file_digest(src, "sha256").hexdigest() != DIGEST:
            raise SystemExit(
                f"Checksum mismatch. Move {archive} aside and rerun npm run materials."
            )
    with zipfile.ZipFile(archive) as pack:
        for path in required + [Path("materials/LICENSE")]:
            path.parent.mkdir(exist_ok=True, parents=True)
            if path.exists() and path.stat().st_size:
                continue
            partial = path.with_suffix(".part")
            with pack.open(path.as_posix()) as src, partial.open("wb") as dst:
                shutil.copyfileobj(src, dst)
            partial.replace(path)
    print("Verified the archive and extracted 60 maps.")


if __name__ == "__main__":
    ensure_maps()
