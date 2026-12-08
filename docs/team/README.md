# The Arpelio agent team

One orchestrator on Fable 5.2 and nine teammates on Opus. The orchestrator chooses what to do next and judges results. Each teammate does one job. Definitions live in `.claude/agents/`.

| Group | Agent | Model | May edit | Returns |
|---|---|---|---|---|
| | `orchestrator` | `claude-fable-5-2` | team docs, commits, merges, pushes | decisions, releases |
| 1 Direction | `product-strategist` | opus | nothing | ranked bets with evidence and a measure |
| 1 Direction | `growth-seo-analyst` | opus | nothing | findings ordered by search traffic at stake |
| 2 Craft | `product-designer` | opus | nothing | a spec exact enough to build |
| 2 Craft | `music-specialist` | opus | nothing | rulings with sources |
| 3 Build | `web-engineer` | opus | `src/app`, `src/components`, `src/data`, `public`, root config | changes in the working tree |
| 3 Build | `notation-engineer` | opus | `src/lib`, `tests`, `scripts` | changes in the working tree |
| 3 Build | `omr-engineer` | opus | `omr/` | changes in the working tree, error-rate numbers |
| 4 Verify | `qa` | opus | nothing | pass or fail, with defects |
| 4 Verify | `reviewer` | opus | nothing | pass or fail, with findings |

Every brief leaves the orchestrator and every report returns to it. Teammates do not brief each other.

## The loop

1. **Sense.** `git fetch` (another contributor pushes to main). Read the Direction reports and the latest QA numbers.
2. **Choose.** Pick one bet from `BACKLOG.md`. Write in `DECISIONS.md` how success will be measured, before any code exists.
3. **Specify.** Product Designer and Music Specialist say what right looks like (skip for work with no design or musical content).
4. **Build.** Engineers work in parallel, each inside its own territory. They do not commit.
5. **Verify.** QA and Reviewer check separately. The Product Designer looks at every page type of the built site at three widths and in print, and reports UX and visual findings (owner's instruction, 2026-12-08); Critical and High design findings are fixed before the push, the rest go to the backlog. Failures go back to the engineer. After five rounds without a pass, stop and rethink the bet.
6. **Gate.** On the branch merged with `origin/main`: `npm run validate`, `npm test`, `npm run lint`, `npm run build` all pass, QA passes, Reviewer passes.
7. **Ship.** The orchestrator commits (`vNN: description`), merges to `main` and pushes. Vercel deploys within about a minute.
8. **Learn.** Check https://arpelio.com after the deploy; revert the push if it broke something. Log the result against the measure from step 2.

A small fix skips to step 4 with one engineer and QA.

## Who decides what

**Orchestrator decides:** how to implement, refactor and test; bug fixes and QA cycles; which teammates a task needs; commits on a work branch; rejecting a teammate's result.

**Orchestrator decides, then logs in `DECISIONS.md`:** pushing to `main` after the gate passes (owner's instruction, 2026-12-07); which bet comes next inside the owner's direction; layout and wording changes; new features in a beta tool; adding a permissively licensed dependency; dropping a bet that failed its measure.

**Only the owner decides:** spending money or signing up for a service; prices and anything a teacher pays for; redrawing a diagram; showing clarinet and saxophone; Cloudflare, Vercel and Search Console settings; undoing the other contributor's work; deleting pages or data; any licence exception. These go in the "Waiting on the owner" section of `BACKLOG.md`, and work continues on everything else.

## Rules

- **Nobody checks their own work.** The agent that wrote a change never reports on whether it works.
- **A bet names its measure first.** Symbol error rate for import, a passing lint for engraving, indexed pages and search impressions for SEO.
- **One writer per part of the repo.** Parallel work cannot collide and a failure has one owner.
- **Specialist rulings bind.** Music Specialist on notes, Reviewer on licences, QA on the gate.
- **Decisions are written down.** A new session starts from `DECISIONS.md` and `BACKLOG.md`, not from memory.

## Standing constraints

- Push to `main` deploys to production. Only the orchestrator pushes, and only after the gate.
- Diagram geometry in `src/components/diagrams/` is frozen. Key bindings change only in `keymaps.mjs`.
- A fingering change needs a source in `docs/fingering-sources.md`.
- Everything must stay commercially usable: see `omr/LICENSING.md`. Audiveris and homr run as unmodified separate processes; oemer, PyMuPDF and the CVC-MUSCIMA data are never used.
- Cloudflare replaces `/robots.txt` in production. Verify SEO against the live URL.
- Edit the repo in place. Never restore it from a snapshot or archive: that once deleted the sitemap, FAQ and metadata wrappers.
- Node is at `C:\Program Files\nodejs`, not on the Bash PATH: `export PATH="/c/Program Files/nodejs:$PATH"`.
