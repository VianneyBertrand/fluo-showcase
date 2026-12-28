---
name: verify
description: Check Fluo in a real browser before saying "done", on a phone and a computer, in English, French and dark mode, from a visitor's first word to a deleted account, then give Vianney the preview link of the branch. Use after any change to a screen, the exercises, the gaps, the learning steps, the level tests, sign-in, saving, the Worker or the data files, before proposing to put it online, and when Vianney asks whether it works or wants to see it.
---

# Verify Fluo

Goal: show Vianney the change on his phone, and prove that no answer can be lost. Nothing is real here: the server runs on a
throwaway folder, no mail is sent, no account or key is needed.

## Run

```bash
bash scripts/verify.sh setup            # once, on a new machine or in the cloud
bash scripts/verify.sh quick gaps learn # the screens you touched, six views each
bash scripts/verify.sh full             # every screen, the journeys, the tests, the build for Cloudflare: about three minutes
bash scripts/verify.sh serve            # run the app, to look at one detail (/?demo is filled)
bash scripts/verify.sh link             # after a push, wait for the preview link and print it
```

- **A setting or a word** (spacing, colour, sentence): `quick` with the screens it touches, look, done. No test, even when it
  goes online: Vianney asked for this several times.
- **A screen or one component** (layout, a banner, a button that moves): `quick` with the screens it touches, and the tests of
  the files changed. Not `full`: Vianney has said so more than once, the last time on 27/12/2026.
- **`full`, once, only for**: saving or the format of the answers, accounts, the Worker, the data files, a component most
  screens use, or a big change just before it goes online.
- The names of the screens are at the top of `scripts/verify.sh`.

## Look, do not just read the ✓

The script sees a script error, a missing file, a page too wide, a wrong language, an unfinished text, a demo that calls the
server, a call to another site, and in dark mode the letters of a highlighted text that stick out of the yellow and are lost
in the black (`scripts/verify/letters.mjs`). It does not see a wrong text, an ugly screen, or a letter cut by anything else. Open the captures of the screens you touched
(`captures/`):

- yellow only on what is not known yet;
- **dark mode too** (`-phone-dark`, `-computer-dark`): nothing lost in the black;
- on the phone: nothing cut, edges aligned, the bottom bar never covers a button;
- both languages say the same thing, and French says "tu".

## The components

`full` also opens every component of Storybook (`scripts/verify/stories.mjs`): phone and computer, light and dark, both
languages, with the accessibility rules of axe. Captures in `captures/stories/`. On a preview: `<link>/storybook/`.

## The journeys

`scripts/verify/journeys.mjs`: a visitor highlights a word and finds it again; the same person signs in on two devices, both show
the same answers, signs out, then deletes the account and nothing is left; as a visitor and with an account, a word is learned,
sent back, learned again, and a level test left halfway resumes at the right question. A new way to lose an answer deserves a new
line there.

## Give the link

1. Commit and push the branch, then run `bash scripts/verify.sh link`: it waits until this very version is served.
2. Give Vianney the link **of the screen that changed**, with `?demo` when the screen needs answers:
   `<link>/?demo#/lacunes`.
3. A preview has no database, on purpose: his own answers are not there, and signing in is refused. Say it if he looks for them.
4. No link after five minutes: the script says where to look. Tell him, and give captures instead.

Anyone who has the link can open it. Keep branch names under 45 characters: the name is part of the address.

## If it fails

Read the log it names before changing anything. Unclear cause: run it on `main`. Fix the cause, never remove a check or extend a
delay to get a ✓.

## After "put it online"

Follow "Mise en ligne" in `CLAUDE.md`. Then check that `https://fluo.day/version.json` gives the version of `dist/version.json`, open
the changed screens on `https://fluo.day/?demo`, and that `https://fluo.day/api/me` answers 401. Do not stop halfway to ask for a
permission he already gave.

## Say what is proven

The mode and its result, what you looked at yourself, the link, and what was not checked. This never proves: Safari or a real
iPhone, a real mail, the sound of a word, or his own account.
