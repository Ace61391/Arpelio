import NoteGrid from './NoteGrid';
import { RELATED_LINK } from './RelatedLink';
import { noteIndex } from '@/data/noteIndex';

// Two-step finder: instrument, then note (spec Release 5, 1.2). A server component with no JS: the
// instruments are native radios (one Tab stop, arrow keys change the choice) and CSS :has() shows the
// chosen instrument's notes. Every note is a real link in the HTML, so it works with JavaScript off and
// crawlers see all of them. The panel headings are h2 (the spec has h3): the picker sits right under the
// page's h1 on home and /fingerings, and an h3 there would skip a heading level.
// The hide rules are inside @supports selector(:has(*)): a browser without :has() shows every instrument's
// notes as plain lists (and hides the chips, which could do nothing there) instead of an empty picker.
// Before a choice the empty zone shows one real answer (design review v46 M1, principle 30): the flute B♭4
// fingering as the note page shows it (PickerExample), linked to that page, passed in as `example` and hidden
// by the same :has() rule. Home only: FingeringDiagram is a client module, already loaded on home by the
// instrument cards; importing it here would add about 5 kB of JavaScript to /fingerings.

// "Choose a flute note", "Choose a French horn note"
const inSentence = g => (g.id === 'french-horn' ? g.label : g.label.toLowerCase());

export default function NotePicker({ className = '', example = null }) {
  const groups = noteIndex();
  const css = [
    '@supports selector(:has(*)){',
    '.note-picker [data-np]{display:none}',
    ...groups.map(g => `.note-picker:has(input[value="${g.id}"]:checked) [data-np="${g.id}"]{display:block}`),
    '.note-picker:has(input:checked) [data-np-empty]{display:none}',
    '}',
    '@supports not selector(:has(*)){.note-picker fieldset,.note-picker [data-np-empty]{display:none}.note-picker [data-np]+[data-np]{margin-top:1.5rem}}',
  ].join('\n');

  return (
    <div className={`note-picker rounded-card border border-accent-border bg-white p-4 sm:p-6 shadow-md text-left print:hidden ${className}`}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <fieldset>
        <legend className="w-full text-base font-bold text-ink sm:text-center">Choose your instrument</legend>
        {/* 7 chips on one line from 768 px: px-3 and gap-1.5 until lg (628 px of 654 at 768). */}
        <div className="mt-3 flex flex-wrap gap-2 sm:gap-1.5 lg:gap-2 sm:justify-center">
          {groups.map(g => (
            <label key={g.id} className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-control bg-white px-4 sm:px-3 lg:px-4 text-sm font-semibold text-ink hover:border-accent has-[:checked]:border-accent has-[:checked]:bg-accent-light has-[:checked]:text-accent has-[:checked]:ring-1 has-[:checked]:ring-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
              <input type="radio" name="np-instrument" value={g.id} className="sr-only" />
              {g.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-5 border-t border-line pt-4">
        <div data-np-empty="" className="text-center">
          <p className="text-sm text-body">Then tap a note to see its fingering, like this:</p>
          {example}
        </div>
        {groups.map(g => (
          <section key={g.id} data-np={g.id} aria-labelledby={`np-h-${g.id}`}>
            <h2 id={`np-h-${g.id}`} className="text-base font-bold text-ink">
              Choose a {inSentence(g)} note <span className="text-sm font-normal text-muted">· {g.notes.length} notes, low to high</span>
            </h2>
            {g.caption && <p className="mt-1 text-sm text-muted">{g.caption}</p>}
            <NoteGrid group={g} className="mt-3" />
            <a href={g.chartHref} className={`${RELATED_LINK} mt-4`}>
              See the whole chart<span className="sr-only"> for {inSentence(g)}</span>
            </a>
          </section>
        ))}
      </div>
    </div>
  );
}
