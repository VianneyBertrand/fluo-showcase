# Fluo

An English app for French speakers who already get by: you highlight the words and phrases you do not know yet, and you
only work on those. Live at [fluo.day](https://fluo.day), with a [demo that needs no account](https://fluo.day/?demo).

This is a showcase copy of a private repository: same code, fresh history, no user data.

## Stack

- **Interface**: React, TypeScript, Vite, Tailwind, shadcn on Base UI, React Router
- **Server**: Cloudflare Workers, D1 (accounts), R2 (answers), Resend (sign-in links, no passwords)
- **Quality**: Storybook, Vitest, `node:test`, Playwright, axe, Oxlint, jscpd

## How it is built

I build Fluo with Claude Code. I decide, I judge the screens, and the rules of the work are written in the repository:

- [`CLAUDE.md`](CLAUDE.md): the working rules (what to read before which change, what needs my yes, when a task is done)
- [`docs/`](docs): [product](docs/PRODUCT.md), [design](docs/DESIGN.md), [security](docs/SECURITY.md),
  [specs](docs/specs), [plans](docs/plans) and a dated [decision log](docs/DECISIONS.md)
- [`.claude/skills/verify`](.claude/skills/verify/SKILL.md): checks a change in a real browser, on phone and computer,
  light and dark, French and English
- [`.claude/skills/design-ui`](.claude/skills/design-ui/SKILL.md): how a screen is designed and reviewed
- Also used: five of Addy Osmani's [agent skills](https://github.com/addyosmani/agent-skills), unchanged, and Claude
  Code's `/code-review`

The working documents are in French.

## What to look at

| | |
|---|---|
| `web/src/` | the interface, by component, with its stories and tests |
| `web/src/theme.css` | every colour and size, in one place |
| `lib/` | the logic, without a browser, shared with the server |
| `worker.js`, `server.js` | the API, online and local |
| `test/`, `scripts/verify/` | unit tests, browser journeys, accessibility |

## Run it

Node 22 or later.

```bash
npm ci
npm start           # http://localhost:4321/?demo  (sign-in links are printed in the terminal)
npm run storybook   # every component in every state
npm test            # types, lint, copied code, unit and component tests
```

## Data and credits

| Data | Source | Licence |
|---|---|---|
| Translations, pronunciations, synonyms, some examples | [Wiktionary](https://en.wiktionary.org), via [kaikki.org](https://kaikki.org) | CC BY-SA 4.0 |
| Synonyms | [Open English WordNet](https://en-word.net) | CC BY 4.0 |
| Example sentences | [Tatoeba](https://tatoeba.org), via [manythings.org](https://www.manythings.org/anki/) | CC BY 2.0 FR |
| Word families | Paul Nation's BNC/COCA lists, [Victoria University of Wellington](https://www.wgtn.ac.nz/lals/resources/paul-nations-resources) | Not stated |
| Spoken frequency | SUBTLEX-US (Brysbaert & New, 2009) | Not stated |
| Written against spoken register | [wordfreq](https://github.com/rspeer/wordfreq) and SUBTLEX-US | CC BY-SA 4.0 |
| Fonts | Bricolage Grotesque, Newsreader | SIL OFL, in `public/fonts/` |

Some sentences, phrases and word notes were written by Claude and reviewed in a second pass.

The code is published to be read. No licence is granted to reuse it.
