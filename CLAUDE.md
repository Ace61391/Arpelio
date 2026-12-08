# Arpelio

A Next.js 14 (app router) + Tailwind site for band directors and general-music teachers: fingering charts, a worksheet builder, score import that prints a part with a fingering under every note (the flagship), and a sight-reading builder. A separate Python service in `omr/` reads PDFs and photos into MusicXML.

## Start here
- `docs/team/README.md`: the agent team, the work loop, who decides what, and the standing constraints. Read it before changing anything.
- `docs/team/STRATEGY.md`: the site's one purpose (the place to find a fingering) and the test every piece of work must pass.
- `docs/team/DECISIONS.md`: what was decided and why. `docs/team/BACKLOG.md`: what is next and what is waiting on the owner.
- Agent definitions: `.claude/agents/`. The main session acts as `orchestrator`.

## Commands
Node is at `C:\Program Files\nodejs` and is not on the Bash PATH: `export PATH="/c/Program Files/nodejs:$PATH"`.

| Command | What it does |
|---|---|
| `npm run validate` | Checks fingering data (also runs before every build) |
| `npm test` | Node test runner over `tests/` |
| `npm run lint` | `next lint` |
| `npm run build` | Production build; stop the dev server first |

All four must pass before a push. CI runs the same four on every push and pull request (`.github/workflows/ci.yml`).

## Rules that are easy to break
- A push to `main` deploys to production. `git fetch` first: another contributor pushes to `main` too.
- Edit the repo in place. Never rebuild it from a snapshot or archive.
- Diagram geometry in `src/components/diagrams/` is frozen; key bindings change only in `keymaps.mjs`.
- A fingering change needs a source in `docs/fingering-sources.md`.
- Clarinet and saxophone are `hidden: true` and stay out of links, lists and the sitemap until the owner says otherwise.
- Cloudflare replaces `/robots.txt` in production: verify SEO against https://arpelio.com, not a local build.
- Everything must stay commercially usable: `omr/LICENSING.md`.
- Commits are `vNN: description`, continuing the numbering in `git log`.
