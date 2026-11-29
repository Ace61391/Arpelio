import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "src"))

from arpelio_omr import ensemble  # noqa: E402
from arpelio_omr.pipeline import normalize_xml  # noqa: E402


def note(step, octave, dur=4, typ="quarter", tie=None, alter=None):
    a = f"<alter>{alter}</alter>" if alter is not None else ""
    t = f'<tie type="{tie}"/>' if tie else ""
    n = f'<notations><tied type="{tie}"/></notations>' if tie else ""
    return f"<note><pitch><step>{step}</step>{a}<octave>{octave}</octave></pitch><duration>{dur}</duration>{t}<voice>1</voice><type>{typ}</type>{n}</note>"


def rest(dur=4, measure=False):
    m = ' measure="yes"' if measure else ""
    return f"<note><rest{m}/><duration>{dur}</duration><voice>1</voice></note>"


def score(measures, software="homr", first_attrs=True):
    body = ""
    for i, m in enumerate(measures, 1):
        attrs = "<attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" if i == 1 and first_attrs else ""
        body += f'<measure number="{i}">{attrs}{m}</measure>'
    return (f'<score-partwise version="4.0"><identification><encoding><software>{software}</software></encoding></identification>'
            f'<part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list><part id="P1">{body}</part></score-partwise>')


C4x4 = note("C", 4) * 4


def test_normalize_reorders_alter_and_renames_voice():
    x = normalize_xml(score([note("B", 4, alter=-1).replace("<alter>-1</alter><octave>4</octave>", "<octave>4</octave><alter>-1</alter>") + C4x4[: -0]]))
    assert "<step>B</step><alter>-1</alter><octave>4</octave>" in x
    assert "<part-name>Part 1</part-name>" in x


def test_cleanup_drops_empty_bar_and_renumbers():
    x, ch = ensemble.cleanup(score([C4x4, '<barline location="right"><ending type="stop" number="1"/></barline>', C4x4]))
    assert ch and x.count("<measure ") == 2
    assert 'number="2"' in x and 'number="3"' not in x
    assert "ending" in x  # markup preserved on the previous bar


def test_cleanup_keeps_full_bar_rests_and_multirests():
    x, ch = ensemble.cleanup(score([C4x4, rest(16, measure=True), C4x4]))
    assert not ch
    x, ch = ensemble.cleanup(score([C4x4, rest(16), rest(16), C4x4]))
    assert not ch


def test_cleanup_drops_isolated_incomplete_rest_bar():
    x, ch = ensemble.cleanup(score([C4x4, rest(8), C4x4, C4x4]))
    assert ch and x.count("<measure ") == 3


def test_refine_borrows_tie_across_barline_only():
    primary = score([note("C", 4) * 3 + note("G", 4), note("G", 4) + note("C", 4) * 3])
    secondary = score([note("C", 4) * 3 + note("G", 4, tie="start"), note("G", 4, tie="stop") + note("C", 4) * 3], software="Audiveris")
    x, ch = ensemble.refine(primary, secondary)
    assert ch == ["tie added in bar 1"]
    assert x.count('<tie type="start"') == 1 and x.count('<tie type="stop"') == 1


def test_refine_ignores_in_bar_tie():
    primary = score([note("C", 4) + note("C", 4) + note("D", 4) * 2])
    secondary = score([note("C", 4, tie="start") + note("C", 4, tie="stop") + note("D", 4) * 2], software="Audiveris")
    x, ch = ensemble.refine(primary, secondary)
    assert not ch


def test_octave_shift_applied_only_with_stop():
    up = '<direction><direction-type><octave-shift type="down" size="8"/></direction-type></direction>'
    stop = '<direction><direction-type><octave-shift type="stop" size="8"/></direction-type></direction>'
    aud = score([C4x4, up + note("A", 6) * 2 + stop + note("C", 4) * 2], software="Audiveris 5.11")
    x, ch, _ = ensemble.fix_octave_shifts(aud)
    assert "applied octave line to 2 notes" in ch
    assert x.count("<octave>7</octave>") == 2
    # no stop: do not guess, warn instead
    aud2 = score([C4x4, up + note("A", 6) * 2 + note("C", 4) * 2], software="Audiveris 5.11")
    x2, ch2, _ = ensemble.fix_octave_shifts(aud2)
    assert ch2 == [ensemble.OCTAVE_WARNING] and "<octave>7</octave>" not in x2


def test_octave_shift_transferred_to_primary():
    up = '<direction><direction-type><octave-shift type="down" size="8"/></direction-type></direction>'
    stop = '<direction><direction-type><octave-shift type="stop" size="8"/></direction-type></direction>'
    aud, _, shifted = ensemble.fix_octave_shifts(score([C4x4, up + note("A", 6) * 2 + stop + note("C", 4) * 2], software="Audiveris"))
    homr = score([C4x4, note("A", 6) * 2 + note("C", 4) * 2])
    x, ch = ensemble.refine(homr, aud, shifted)
    assert "applied octave line to 2 notes" in ch
    assert x.count("<octave>7</octave>") == 2
