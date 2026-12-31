"""Run from the project with python3 tests/verify.py [version ...].

Checks the raw QR matrices. The final hand-drawn output needs its own scan test.
"""
from functools import lru_cache
import json
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageOps
import qrcode
import zxingcpp


class Patterns(qrcode.QRCode):
    """Keep the independent encoder's function patterns, leaving data cells unset."""

    def map_data(self, data, mask_pattern):
        pass


@lru_cache(maxsize=None)
def fixed(version, mask):
    qr = Patterns(version=version, error_correction=qrcode.constants.ERROR_CORRECT_L,
                  mask_pattern=mask, border=0)
    qr.add_data("0")
    qr.make(fit=False)
    return [(y, x, bit) for y, row in enumerate(qr.modules)
            for x, bit in enumerate(row) if bit is not None]


def verify(case):
    version, mask, matrix = case["version"], case["mask"], case["matrix"]
    n = 17 + 4 * version
    if len(matrix) != n or any(len(row) != n or set(row) - {0, 1} for row in matrix):
        raise ValueError("Invalid module grid")
    for y, x, bit in fixed(version, mask):
        if matrix[y][x] != bit:
            raise ValueError(f"Wrong function module at ({x}, {y})")
    pixels = bytes(0 if bit else 255 for row in matrix for bit in row)
    image = Image.frombytes("L", (n, n), pixels)
    image = ImageOps.expand(image, border=4, fill=255)
    image = image.resize(((n + 8) * 8,) * 2, Image.Resampling.NEAREST)
    found = zxingcpp.read_barcodes(image, formats=zxingcpp.BarcodeFormat.QRCode)
    expected = case["text"]
    if len(found) != 1 or found[0].bytes != expected.encode("utf-8") or found[0].text != expected:
        raise ValueError(f"Expected {expected!r}, decoded {[r.text for r in found]!r}")


def main():
    script = Path(__file__).with_name("matrices.cjs")
    output = subprocess.check_output(["node", str(script), *sys.argv[1:]], encoding="utf-8")
    versions, masks = set(), set()
    failures = 0
    cases = output.splitlines()
    if not cases:
        raise SystemExit("No matrices generated")
    for line in cases:
        case = json.loads(line)
        versions.add(case["version"])
        masks.add(case["mask"])
        try:
            verify(case)
        except ValueError as error:
            failures += 1
            print(f"FAIL v{case['version']} mask={case['mask']} spend={case['spend']} {error}")
    print(f"{len(cases) - failures}/{len(cases)} matrix checks passed "
          f"({len(versions)} versions, {len(masks)} masks)")
    return int(bool(failures))


if __name__ == "__main__":
    sys.exit(main())
