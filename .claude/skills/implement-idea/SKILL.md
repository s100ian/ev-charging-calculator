---
name: implement-idea
description: Build one feature from the docs/ideas backlog, with tests, and open a pull request for it. With no argument, lists the ideas that are left.
argument-hint: "[idea name]"
disable-model-invocation: true
---

# Implement an idea from the backlog

Requested idea: `$ARGUMENTS`

## 1. Pick the idea

- **No idea given:** read `docs/ideas/README.md`, list what is not built yet in its recommended order with one line each, recommend one, and stop. Change nothing.
- **Idea given:** match it to a file in `docs/ideas/`; a partial name is fine. If it matches none or several, show the closest ones and ask.
- **Already built:** say so and stop. For a partly built idea, build only what is missing.

## 2. Check the spec against the app

The specs are proposals, and the app has changed since they were written. Some mention inputs and functions that no longer exist.

- Read the spec, then the code it touches. When they disagree, the code is right.
- Never bring back something that was removed on purpose. If the spec depends on it, look at `git log` for why it went, and adapt the idea to how the app works now.
- Do not rely on the status list alone; check that the feature is really missing.
- Leave out optional scope ("optionally", "consider") unless it is nearly free.

Then tell the user in a few lines what you will build, what you are leaving out, and where you depart from the spec. Carry on without waiting, unless there is a choice only they can make and a wrong guess would waste the work. In that case, ask.

## 3. Build it

- Start a new branch from the latest `main`. If there are uncommitted changes, stop and ask first.
- Follow `CLAUDE.md`. In particular, math goes in `src/utils/calculations.ts`, derived values go in `src/hooks/`, and new saved inputs go through `src/utils/storage.ts`.
- Values saved by earlier versions must still load, and new ones need a safe default.
- Add no new dependencies unless the user agrees.

## 4. Test it

- Turn each success criterion into at least one test: unit tests for math, component tests for display, Playwright for what the user does.
- In Playwright tests, find elements by role, label or `data-testid`, not by position (`.nth()`), so adding a tile does not break them.
- Cover the edges the feature touches, such as empty input, 0% and 100% SoC, and the slow phase above 99%.
- Run `npm run verify:all`. Do not lower thresholds or weaken existing tests to get it to pass. Change an existing test only if the feature is meant to change that behavior, and say so in the pull request.
- Look at the result in a browser at phone width (390px), in light and dark mode, and fix what looks wrong.

## 5. Hand it over

- Update the status list in `docs/ideas/README.md`, and the root `README.md` features if they changed.
- Commit, push the branch and open a pull request to `main`. If you have no way to open one, push and give the user the link to create it. Never merge it.
- In the pull request, list each success criterion with how it was checked, what was left out, and any departure from the spec.
- Tell the user what was built, show the phone screenshot, and name anything they should decide.
