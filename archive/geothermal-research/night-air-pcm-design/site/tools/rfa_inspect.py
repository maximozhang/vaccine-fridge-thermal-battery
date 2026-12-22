"""Inspect a Revit family (.rfa) without Revit.

Revit files are OLE compound documents. This prints the Revit version and save path,
saves the embedded preview PNG, and lists readable text from the gzip-compressed
partitions (parameter names and text values). 3D geometry is a proprietary binary
format and is not decoded.

    pip install olefile
    python tools/rfa_inspect.py path/to/family.rfa out_dir
"""
import os, re, sys, zlib
import olefile


def gunzip_all(data):
    out, i = b"", 0
    while (j := data.find(b"\x1f\x8b\x08", i)) >= 0:
        try:
            z = zlib.decompressobj(16 + zlib.MAX_WBITS)
            out += z.decompress(data[j:])
            i = len(data) - len(z.unused_data)
        except zlib.error:
            i = j + 3
    return out


def main(path, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    f = olefile.OleFileIO(path)
    info = f.openstream("BasicFileInfo").read().decode("utf-16-le", "ignore")
    print("".join(c for c in info if c.isprintable() or c == "\n").strip()[:400], "\n")
    prev = f.openstream("RevitPreview4.0").read()
    if (k := prev.find(b"\x89PNG")) >= 0:
        png = os.path.join(out_dir, "preview.png")
        open(png, "wb").write(prev[k:])
        print("preview image ->", png)
    text = set()
    for name in f.listdir():
        if name[0] == "Partitions":
            raw = gunzip_all(f.openstream("/".join(name)).read())
            text |= {m.decode("utf-16-le") for m in re.findall(rb"(?:[\x20-\x7e]\x00){4,}", raw)}
            text |= {m.decode() for m in re.findall(rb"[\x20-\x7e]{6,}", raw)}
    keep = sorted(t for t in text if len(re.findall(r"[A-Za-z]", t)) >= 4 and "UUU" not in t)
    out = os.path.join(out_dir, "strings.txt")
    open(out, "w", encoding="utf-8").write("\n".join(keep))
    print(f"{len(keep)} readable strings -> {out}")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "rfa_out")
