#!/usr/bin/env python3
from pathlib import Path
import hashlib
import sys

ROOT = Path(__file__).resolve().parents[1]

EXPECTED = {
    "UnityProject/Assets/Crows/ThirdParty/CC0/Quaternius/man.glb":
        "573a307866ad59b58d4127665a92d7306eb78fef",
    "UnityProject/Assets/Crows/ThirdParty/CC0/Quaternius/ranger.glb":
        "d8182f0115b848e18e772ade5bcba4d512cadcd0",
    "UnityProject/Assets/Crows/ThirdParty/CC0/LostStorm/headgear.glb":
        "22ec6f04a39d4276ba3cd15f5074d6439371ad2d",
    "UnityProject/Assets/Crows/ThirdParty/CC0/Quaternius/bat.glb":
        "df8ca096a6ced292899c680bc53c6d82736c2cbe",
    "UnityProject/Assets/Crows/ThirdParty/CC0/Quaternius/spider.glb":
        "96dc3df672113566c180fb0f662bc978a7739c91",
}

errors = []


def git_blob_sha(data: bytes) -> str:
    header = f"blob {len(data)}\0".encode("ascii")
    return hashlib.sha1(header + data).hexdigest()


for relative, expected_sha in EXPECTED.items():
    path = ROOT / relative

    if not path.exists():
        errors.append(f"Missing CC0 asset: {relative}")
        continue

    data = path.read_bytes()

    if len(data) < 1024:
        errors.append(
            f"CC0 asset unexpectedly small: {relative} ({len(data)} bytes)"
        )
        continue

    actual = git_blob_sha(data)

    if actual != expected_sha:
        errors.append(
            f"CC0 asset integrity mismatch: {relative}: "
            f"expected {expected_sha}, got {actual}"
        )

manifest = ROOT / (
    "UnityProject/Assets/Crows/ThirdParty/CC0/"
    "ZERO_COST_ASSET_MANIFEST.md"
)
license_file = ROOT / (
    "UnityProject/Assets/Crows/ThirdParty/CC0/"
    "CC0-1.0.txt"
)
binder = ROOT / (
    "UnityProject/Assets/Crows/Editor/"
    "Alpha4Cc0AssetBinder.cs"
)

if not manifest.exists():
    errors.append("Missing zero-cost asset provenance manifest")
else:
    manifest_text = manifest.read_text(encoding="utf-8")
    for expected_sha in EXPECTED.values():
        if expected_sha not in manifest_text:
            errors.append(
                f"Provenance manifest missing source SHA: {expected_sha}"
            )

if not license_file.exists():
    errors.append("Missing CC0 license reference")

if not binder.exists():
    errors.append("Missing Unity CC0 asset binder")
else:
    binder_text = binder.read_text(encoding="utf-8")
    for token in (
        "TryUpgradePlayer",
        "UpgradeEnemyProxies",
        "AssetDatabase.LoadAssetAtPath<GameObject>",
        "Procedural Alpha 4 visuals remain active",
    ):
        if token not in binder_text:
            errors.append(f"CC0 asset binder missing: {token}")

if errors:
    print("Dungeons & Crows zero-cost asset contract FAILED:")
    for error in errors:
        print(f" - {error}")
    sys.exit(1)

print("Dungeons & Crows zero-cost asset contract OK")
print(f" assets={len(EXPECTED)}")
print(" license=CC0-1.0")
print(" provenance=git-blob-sha-verified")
print(" unity_binding=safe-fallback")
