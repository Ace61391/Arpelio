# Licensing notes for the score importer (PDF/image → MusicXML)

Goal: everything Arpelio builds or ships must be usable in a paid product.
This is an engineering summary, not legal advice. Have a lawyer review it before launch.

## What we ship and run in production

| Component | Role | License | Commercial use | Conditions we must meet |
|---|---|---|---|---|
| `arpelio_omr` (this folder) | our pipeline, scoring, API | ours (proprietary) | yes | none |
| Audiveris 5.11 | OMR engine (clean prints/PDFs) | AGPL-3.0 | yes | run **unmodified** as a separate process (CLI); offer its source (link to upstream release) to users of the service; if we ever patch it, publish our patched source |
| homr 0.7.1 (+ its ONNX models) | OMR engine (photos) | AGPL-3.0; training data CC0 / CC-BY 4.0 per its LICENSE_FAQ (GrandStaff's license unstated at source, MIT on Hugging Face) | yes | same as Audiveris; credit CC-BY datasets (DeepScoresV2, PDMX) in an attributions page |
| music21 | MusicXML parsing/scoring | BSD-3 | yes | keep notice |
| pypdfium2 / PDFium | PDF rasterizing | Apache-2.0 / BSD-3 | yes | keep notice |
| OpenCV (headless), NumPy, Pillow | image handling | Apache-2.0 / BSD / HPND | yes | keep notice |
| onnxruntime, rapidocr (homr deps) | inference | MIT / Apache-2.0 | yes | keep notice |
| FastAPI, Starlette, Uvicorn | HTTP service | MIT / BSD | yes | keep notice |
| certifi | CA bundle | MPL-2.0 | yes | unmodified, notice |

How the AGPL engines stay separate:
- `engines.py` only runs Audiveris and homr as **subprocesses**. No engine code is imported or linked. (homr sits in the same virtualenv purely to install its CLI. For production, put it in its own venv or container layer to make that separation obvious.)
- The Next.js site talks to the importer over HTTP. Under the AGPL, each engine stays a separate program, so Arpelio's own source is not affected.
- The `/import` page should show an "Open-source components" link that names Audiveris and homr, gives their licenses, and links to their exact source releases. That satisfies the AGPL §13 offer.

## Deliberately excluded

| Component | Why |
|---|---|
| **oemer** | Its models are trained on data tied to CVC-MUSCIMA / MUSCIMA++, which are **CC BY-NC-SA 4.0 (non-commercial)**. |
| **PyMuPDF** | AGPL, and it would be *imported* into our process. pypdfium2 is used instead. |
| CVC-MUSCIMA, MUSCIMA++ datasets | Non-commercial. Never train or fine-tune on them. |

## Development-only tools (never shipped or hosted)

| Tool | License | Note |
|---|---|---|
| MuseScore 4 | GPL-3.0 | Used only on a dev machine to render QA fixtures. It is not part of the product. |

## QA corpus

`qa/make_fixtures.py` generates every test melody from a fixed random seed, so the test scores are our own work with no third-party copyright. Do not add copyrighted method-book pages to the repo as fixtures.

## If we later want zero AGPL

Options, in order of effort:
1. Ask the Audiveris maintainers about a commercial license. The homr FAQ states it cannot offer one.
2. Train our own model only on CC0 / CC-BY data (OpenScore, PDMX, DeepScoresV2, plus our own synthetic renders).
