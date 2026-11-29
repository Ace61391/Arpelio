# Arpelio score importer (PDF / image → MusicXML)

A separate Python service that reads sheet music from a PDF or a photo and returns MusicXML. The `/import` page loads that MusicXML exactly like an uploaded `.musicxml` file. It also unzips `.mxl` files.

```
upload ─► rasterize PDF (pypdfium2) ─┬─► Audiveris (CLI) ─┐
                                     └─► homr (CLI)  ─────┴─► score each result for plausibility ─► pick ─► normalize ─► MusicXML
```

- **Engines:** both run as separate, unmodified subprocesses. See [LICENSING.md](LICENSING.md); everything is cleared for commercial use.
- **Choosing a result:** with no ground truth available, each candidate is scored on how many bars add up to the time signature, whether the pitch range is sensible, and note density (`musicxml_stats.plausibility`). The best one wins, and a warning is shown below 0.6.

## Setup (Windows dev box)

```powershell
winget install Musescore.Musescore audiveris.org.Audiveris astral-sh.uv   # MuseScore is only for QA
cd omr
uv sync
uv run homr --init            # downloads the homr models (~300 MB)
```

## Use

```powershell
uv run python -m arpelio_omr.cli path\to\score.pdf -o out.musicxml
uv run uvicorn arpelio_omr.server:app --port 8765
```

Then run the site with `NEXT_PUBLIC_OMR_URL=http://localhost:8765 npm run dev`. If that variable is unset, `/import` accepts MusicXML only, exactly as it did before.

API: `POST /convert` (multipart `file`) returns `{musicxml, engine, confidence, warnings}`.
- Accepts PDF, PNG, JPG or `.mxl`, at most 20 MB and 10 pages. The file's leading bytes must match its extension.
- Runs at most `ARPELIO_OMR_CONCURRENCY` conversions at once (default 2). Further requests get a 503 with `Retry-After`.

## QA loop

```powershell
uv run python qa/make_fixtures.py     # fixtures 01-10: plain single-line parts
uv run python qa/make_realistic.py    # fixtures 11-20: ties, triplets, slurs, dynamics, repeats, multi-bar rests, 8va...
uv run python qa/run_qa.py cycleN     # MuseScore renders PDF/PNG -> scan/photo/harsh variants -> importer -> compare
```

Reports go to `qa/reports/cycleN.md`. Metrics are symbol error rates (edit distance ÷ length of the truth) over notes and rests:
- `full`: pitch and duration
- `pitch`: MIDI pitch only
- `rhythm`: duration only

## Engraving lint (visual + functional QA of the site)

With the dev server running (`npm run dev`), run:

```powershell
cd qa/js; npm install; node engraving_lint.mjs <name>             # every fixture x every instrument
node engraving_lint.mjs selftest --only 18_ --selftest            # proves the checker catches a planted collision
```

The lint drives headless Chrome through `/import?qa=...` (a hook that exists only in dev builds) and checks every engraved page for:
- overlaps: fingering column vs any notation ink, column vs column, running header vs music
- columns that leave the page or reach into the bottom margin
- staff height (7–10 mm), side margins (≥ 0.5 in), the title, and running headers on pages 2+
- notes without a fingering

The report goes to `qa/reports/<name>.md`.

`node download_check.mjs` checks the two Download MusicXML buttons end to end:
- every downloaded file opens in MuseScore
- the part file declares its transposition
- uploading a downloaded part again engraves identical notes

### Sight-reading builder (`/sight-reading`)

```powershell
node engraving_lint.mjs <name> --sight   # four sheets per instrument, all nine instruments
node sight_check.mjs                     # functional checks
```

The `--sight` lint runs the same overlap, margin and staff checks on generated sheets. The four sheets per instrument cover the presets, rhythm levels 1–4, 2/4, 3/4 and 4/4, and every fingering mode.

`sight_check.mjs` covers:
- presets and note buttons
- fingering modes ("first time only" and "none") and note names
- "New exercises", and that a shared link reproduces the identical sheet
- MusicXML download: opens in MuseScore, transposition declared
- playback highlight follows the notes; Stop clears it
- instrument switching and the empty state
- phone width, and no console errors

The generator's musical rules are unit-tested in `tests/sightReading.test.mjs` (`npm test`).

## Deploying

Vercel cannot run Java or ONNX, so this needs its own small container (Fly.io, Render, Cloud Run, or a VPS). Requirements:
- about 2 GB RAM
- CPU is enough: roughly 10–30 s per page

Set `ARPELIO_ORIGINS` to the site's origin.
