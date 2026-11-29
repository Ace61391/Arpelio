"""Render MusicXML with MuseScore 4 (PDF + PNG pages). QA-only tool; never shipped."""
import os
import subprocess
import sys
from pathlib import Path

MSCORE = os.environ.get("MSCORE", r"C:\Program Files\MuseScore 4\bin\MuseScore4.exe")


def render(src: Path, out_dir: Path, fmt: str, dpi: int = 300) -> list[Path]:
    """Render src to out_dir/<stem>.<fmt>. PNG output is one file per page (<stem>-1.png ...)."""
    out_dir.mkdir(parents=True, exist_ok=True)
    target = out_dir / f"{src.stem}.{fmt}"
    cmd = [MSCORE, "-o", str(target)]
    if fmt == "png":
        cmd += ["-r", str(dpi)]
    cmd.append(str(src))
    env = dict(os.environ, QT_QPA_PLATFORM=os.environ.get("QT_QPA_PLATFORM", ""))
    subprocess.run(cmd, check=False, capture_output=True, timeout=180, env=env)
    if fmt == "png":
        pages = sorted(out_dir.glob(f"{src.stem}-*.png"), key=lambda p: int(p.stem.rsplit("-", 1)[1]))
        return pages
    return [target] if target.exists() else []


if __name__ == "__main__":
    src = Path(sys.argv[1])
    fmt = sys.argv[3] if len(sys.argv) > 3 else "pdf"
    print(render(src, Path(sys.argv[2]), fmt))
