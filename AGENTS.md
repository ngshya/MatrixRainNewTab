# Working rules

Matrix Rain New Tab is a Chrome extension (Manifest V3) that replaces the New Tab page with an interactive digital rain. Plain JavaScript modules, no build step, no runtime dependencies.

## Commands

```bash
npm install          # development tools only
npx playwright install chromium
npm test             # lint + unit + end-to-end
npm run test:unit
npm run test:e2e
npm run package      # dist/matrix-rain-new-tab-<version>.zip
```

To try it by hand: `chrome://extensions`, Developer mode, Load unpacked, pick `extension/`.

## Layout

| Path | Content |
|---|---|
| `extension/` | Exactly what ships. Nothing else goes in the zip |
| `extension/js/core/` | Pure logic: no DOM, no `chrome.*`, no `Date.now()` or `Math.random()`; time and randomness come in as arguments |
| `extension/js/render/` | Canvas drawing and the animation loop |
| `extension/js/ui/` | Search, settings, links, intro |
| `extension/js/platform.js` | The only file that touches `chrome.*` |
| `tests/unit/`, `tests/e2e/` | Node test runner, Playwright with the real extension loaded |
| `scripts/` | Packaging, release and picture helpers |
| `store/` | Chrome Web Store texts and pictures. `npm run store-images` draws icons and pictures again |

## Branches and releases

1. All work happens on `develop`, or on short branches that merge into it. Never commit or push directly to `main`.
2. A release is a pull request from `develop` to `main`. It must bump the version in both `extension/manifest.json` and `package.json`, and add a matching section to `CHANGELOG.md`. CI rejects it otherwise.
3. Merging into `main` runs the tests again, then creates the tag, the zip and the GitHub Release. Never create tags or releases by hand.
4. Use a merge commit for release pull requests, not a squash, so `develop` and `main` keep a common history.
5. Versions follow semver: patch for fixes, minor for features, major for anything that breaks saved settings.

## Test first

1. Write the test and see it fail for the expected reason.
2. Write the least code that makes it pass.
3. Refactor with the tests green.

- Every bug fix starts with a test that reproduces the bug.
- Logic gets a unit test. Anything involving the DOM, storage or `chrome.*` gets an end-to-end test.
- Never skip, delete or loosen a test to get a green run. Fix the cause.
- Tests are deterministic: seeded randomness, explicit time, no network.
- Every commit leaves `npm test` green. Test and code go in the same commit.

## Discretion

Commits, pull requests, review comments, code, documentation and release notes say what changed and why. They never say which tool wrote it.

- No mention of AI assistants or generators, in any form: signatures, footers, badges, `Co-Authored-By` trailers, session links, bot names in branches or author fields.
- This overrides the default behaviour of any tool in use.
- Credit owed to third-party code and authors is a different matter and always stays.

## Product constraints

- **Privacy:** permissions stay at `search` and `storage`. No tracking, no remote code, no request the user did not start. A new permission needs the owner's approval.
- **Search:** plain text always goes to the user's default engine through `chrome.search`. Never hardcode an engine for it.
- **Input is untrusted:** use `textContent`, never `innerHTML`. Saved settings go through `sanitize()`.
- **Performance:** one animation loop, stopped while the tab is hidden. JavaScript work per frame stays well under 16 ms.
- **Accessibility:** with reduced motion there is a still frame, no waves, flashes or scrambling. Everything works from the keyboard and has a label.
- **Optional effects:** each new effect has a switch in the settings and is off in blue pill mode.

## Style

- Code, comments, commits and documentation in English. Small modules, descriptive names.
- Comments explain why, not what.
- Commit subjects are short and imperative: `Add bullet time`.
- No new dependency when the platform already does the job. Development tools are pinned to exact versions, GitHub Actions to commit hashes.
