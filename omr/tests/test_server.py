import io
import sys
import zipfile
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

from fastapi.testclient import TestClient  # noqa: E402

from arpelio_omr.server import app  # noqa: E402

client = TestClient(app)
TRUTH = ROOT / "qa" / "fixtures" / "truth" / "01_c_major_quarters.musicxml"
RENDERED = ROOT / "qa" / "fixtures" / "rendered" / "01_c_major_quarters-1.png"


def test_health():
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["ok"]


def test_rejects_unknown_type():
    r = client.post("/convert", files={"file": ("notes.txt", b"hello", "text/plain")})
    assert r.status_code == 415


def test_rejects_mismatched_contents():
    r = client.post("/convert", files={"file": ("score.pdf", b"not a pdf at all", "application/pdf")})
    assert r.status_code == 415


def test_mxl_is_unzipped():
    xml = TRUTH.read_text(encoding="utf-8")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("META-INF/container.xml", '<container><rootfiles><rootfile full-path="score.xml"/></rootfiles></container>')
        z.writestr("score.xml", xml)
    r = client.post("/convert", files={"file": ("score.mxl", buf.getvalue(), "application/octet-stream")})
    assert r.status_code == 200
    assert r.json()["musicxml"] == xml


def test_bad_mxl():
    r = client.post("/convert", files={"file": ("score.mxl", b"PK\x03\x04garbage", "application/octet-stream")})
    assert r.status_code == 422


@pytest.mark.skipif(not RENDERED.exists(), reason="run qa/run_qa.py once to render fixtures")
def test_png_end_to_end():
    r = client.post("/convert", files={"file": ("page.png", RENDERED.read_bytes(), "image/png")})
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["engine"] in ("homr", "audiveris")
    assert "<score-partwise" in j["musicxml"]
    assert j["confidence"] > 0.6


def test_rejects_formats_the_site_does_not_offer():
    r = client.post("/convert", files={"file": ("page.tif", b"II*\x00" + b"0" * 100, "image/tiff")})
    assert r.status_code == 415


def test_magic_bytes_must_match_extension():
    png = b"\x89PNG\r\n\x1a\n" + b"0" * 100
    r = client.post("/convert", files={"file": ("photo.jpg", png, "image/jpeg")})
    assert r.status_code == 415


def test_mxl_zip_bomb_refused():
    import zipfile as zf

    buf = io.BytesIO()
    with zf.ZipFile(buf, "w", compression=zf.ZIP_DEFLATED) as z:
        z.writestr("score.xml", b"<a>" + b" " * (40 * 1024 * 1024) + b"</a>")  # 40 MB of spaces, tiny compressed
    data = buf.getvalue()
    assert len(data) < 1024 * 1024
    r = client.post("/convert", files={"file": ("score.mxl", data, "application/octet-stream")})
    assert r.status_code == 422


def test_too_many_pdf_pages(tmp_path):
    import pypdfium2 as pdfium

    from arpelio_omr.pipeline import MAX_PAGES

    pdf = pdfium.PdfDocument.new()
    for _ in range(MAX_PAGES + 1):
        pdf.new_page(612, 792)
    out = tmp_path / "many.pdf"
    pdf.save(str(out))
    pdf.close()
    r = client.post("/convert", files={"file": ("many.pdf", out.read_bytes(), "application/pdf")})
    assert r.status_code == 413
