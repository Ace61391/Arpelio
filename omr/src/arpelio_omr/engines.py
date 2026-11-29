"""Wrappers around external OMR engines.

Both engines are AGPL-3.0 and are invoked strictly as separate, unmodified
processes (subprocess / CLI). No engine code is imported or linked into this
package. See omr/LICENSING.md.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path

AUDIVERIS = os.environ.get("AUDIVERIS_BIN", r"C:\Program Files\Audiveris\Audiveris.exe")


@dataclass
class EngineResult:
    engine: str
    xml_path: Path | None
    log: str
    seconds: float
    error: str | None = None


def audiveris_available() -> bool:
    return Path(AUDIVERIS).exists() or shutil.which(AUDIVERIS) is not None


def homr_available() -> bool:
    return shutil.which("homr") is not None or _homr_cmd() is not None


def _homr_cmd() -> list[str] | None:
    exe = Path(sys.executable).with_name("homr.exe" if os.name == "nt" else "homr")
    if exe.exists():
        return [str(exe)]
    if shutil.which("homr"):
        return ["homr"]
    return None


def _run(cmd, timeout, cwd=None):
    t0 = time.time()
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, cwd=cwd,
                       encoding="utf-8", errors="replace")
    return p, time.time() - t0


def run_audiveris(inputs: list[Path], work: Path, timeout: int = 600) -> EngineResult:
    """Audiveris reads PDFs and images natively. Multiple images = one book each; we pass one input."""
    out = work / "audiveris"
    out.mkdir(parents=True, exist_ok=True)
    cmd = [AUDIVERIS, "-batch", "-transcribe", "-export", "-output", str(out), "--", *map(str, inputs)]
    try:
        p, secs = _run(cmd, timeout)
    except subprocess.TimeoutExpired:
        return EngineResult("audiveris", None, "", timeout, "timeout")
    except OSError as e:  # missing or blocked executable
        return EngineResult("audiveris", None, "", 0, f"could not start: {e}")
    mxls = sorted(out.rglob("*.mxl"))
    if not mxls:
        return EngineResult("audiveris", None, p.stdout[-4000:] + p.stderr[-4000:], secs, "no output")
    if len(mxls) > 1:
        # Audiveris split the input into several movements; we do not merge them,
        # so homr (which reads the pages as one piece) is used for this upload.
        return EngineResult("audiveris", None, p.stdout[-2000:], secs, f"{len(mxls)} movements, not merged")
    return EngineResult("audiveris", mxls[0], p.stdout[-2000:], secs)


def run_homr(images: list[Path], work: Path, timeout: int = 600) -> EngineResult:
    cmd0 = _homr_cmd()
    if cmd0 is None:
        return EngineResult("homr", None, "", 0, "homr not installed")
    out = work / "homr"
    out.mkdir(parents=True, exist_ok=True)
    local = []
    for i, img in enumerate(images):
        dst = out / f"page{i + 1:03d}{img.suffix.lower()}"
        shutil.copy(img, dst)
        local.append(dst)
    try:
        p, secs = _run([*cmd0, *map(str, local)], timeout, cwd=out)  # title detection on: handouts need the piece name
    except subprocess.TimeoutExpired:
        return EngineResult("homr", None, "", timeout, "timeout")
    except OSError as e:
        return EngineResult("homr", None, "", 0, f"could not start: {e}")
    if len(local) == 1:
        xml = local[0].with_suffix(".musicxml")
    else:
        xml = out / f"merged_{local[0].stem}.musicxml"
    if not xml.exists():
        cands = sorted(out.glob("*.musicxml"))
        xml = cands[0] if cands else None
    err = None if xml else "no output"
    return EngineResult("homr", xml, p.stdout[-2000:] + p.stderr[-2000:], secs, err)
