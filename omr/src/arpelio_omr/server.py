"""HTTP API for the importer.

    uv run uvicorn arpelio_omr.server:app --port 8765

POST /convert  (multipart field "file": PDF, PNG, JPG or .mxl; max 20 MB, 10 pages)
  -> {"musicxml": "...", "engine": "...", "confidence": 0.93, "warnings": [...]}
"""
import asyncio
import io
import os
import tempfile
import zipfile
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from starlette.concurrency import run_in_threadpool

from . import engines
from .pipeline import MAX_PAGES, TooManyPages, convert

MAX_BYTES = 20 * 1024 * 1024
MAX_UNZIPPED = 30 * 1024 * 1024
# Each conversion runs two engines for 10-30 s per page; more than this in
# parallel just thrashes the CPU. Extra requests get a clean 503 to retry.
MAX_CONCURRENT = int(os.environ.get("ARPELIO_OMR_CONCURRENCY", "2"))

# extension -> accepted leading bytes
MAGIC = {
    ".pdf": (b"%PDF",),
    ".png": (b"\x89PNG\r\n\x1a\n",),
    ".jpg": (b"\xff\xd8\xff",),
    ".jpeg": (b"\xff\xd8\xff",),
    ".mxl": (b"PK\x03\x04",),
}

app = FastAPI(title="Arpelio score importer")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("ARPELIO_ORIGINS", "http://localhost:3000,https://arpelio.com").split(","),
    allow_methods=["POST", "GET"],
    allow_headers=["*"],
)
_slots = asyncio.Semaphore(MAX_CONCURRENT)


@app.get("/health")
def health():
    return {"ok": True, "audiveris": engines.audiveris_available(), "homr": engines.homr_available()}


def unzip_mxl(data: bytes) -> str:
    """MusicXML text from a compressed .mxl, refusing zip bombs."""
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        names = z.namelist()
        root = None
        if "META-INF/container.xml" in names:
            import re

            m = re.search(rb'full-path="([^"]+)"', z.read("META-INF/container.xml"))
            root = m.group(1).decode() if m else None
        if root is None:
            root = next(n for n in names if n.endswith((".xml", ".musicxml")) and not n.startswith("META-INF"))
        if z.getinfo(root).file_size > MAX_UNZIPPED:
            raise ValueError("unzipped score too large")
        return z.read(root).decode("utf-8", errors="replace")


@app.post("/convert")
async def convert_endpoint(file: UploadFile = File(...)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in MAGIC:
        raise HTTPException(415, "Upload a PDF, PNG, JPG or .mxl file.")
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File is larger than 20 MB.")
    if not data.startswith(MAGIC[ext]):
        raise HTTPException(415, "File contents do not match its extension.")

    if ext == ".mxl":  # compressed MusicXML: no OMR needed
        try:
            xml = unzip_mxl(data)
        except (zipfile.BadZipFile, KeyError, StopIteration, ValueError):
            raise HTTPException(422, "This .mxl file could not be opened.")
        return {"musicxml": xml, "engine": None, "confidence": 1.0, "warnings": []}

    if _slots.locked():
        raise HTTPException(503, "The score reader is busy. Please try again in a minute.", headers={"Retry-After": "30"})
    async with _slots:
        # Windows: an engine killed on timeout can hold files briefly; never let
        # temp cleanup turn a finished conversion into an error
        with tempfile.TemporaryDirectory(prefix="arpelio-up-", ignore_cleanup_errors=True) as d:
            src = Path(d) / f"upload{ext}"
            src.write_bytes(data)
            try:
                res = await run_in_threadpool(convert, src, ("audiveris", "homr"), Path(d) / "work")
            except TooManyPages:
                raise HTTPException(413, f"Please upload at most {MAX_PAGES} pages at a time.")
            except Exception:
                raise HTTPException(422, "This file could not be read. Try the original PDF or a sharper photo.")
    if not res.xml:
        raise HTTPException(422, "Could not read any music from this file. Try a sharper, straight-on photo or the original PDF.")
    return {"musicxml": res.xml, "engine": res.engine, "confidence": res.confidence, "warnings": res.warnings}
