# Contributing to OutSystems UI

OutSystems UI provides the TypeScript behaviors and SCSS styles for the UI patterns used in OutSystems Reactive Web and Native Mobile applications. Contributions are welcome from both the UI Components team and external contributors.

## Development Setup

### Prerequisites

- **Node.js 24** — the toolchain is pinned via [Volta](https://volta.sh) (`volta` field in `package.json`, Node 24.13.1 / npm 11.18.0), and CI builds on Node 24. The `engines` field still allows older Node, but use 24 to match CI.
- [Visual Studio Code](https://code.visualstudio.com/) is recommended. Accept the workspace extension recommendations in `.vscode/extensions.json` (Prettier, ESLint, Stylelint, Document This, Git Blame).

### Installation

1. Fork the repository (external contributors) and clone it locally.
2. Run `npm run setup` — installs dependencies and immediately starts the dev server at `http://localhost:3000`.

Note: `.npmrc` sets `min-release-age=7`, so freshly published package versions are not installable for 7 days. This is intentional; do not remove it when bumping dependencies.

```
src/
├── scripts/              TypeScript source code
│   ├── OSFramework/      Internal framework (not invoked directly)
│   │   ├── Behaviors/    Pattern behavior classes
│   │   ├── Event/        Event management
│   │   ├── Helper/       Utility classes
│   │   ├── Interface/    Generic interfaces
│   │   └── Pattern/      UI patterns (Accordion, Carousel, etc.)
│   ├── OutSystems/       Public APIs
│   │   └── OSUI/         OutSystems UI public APIs
│   └── Providers/        Third-party library integrations
│       ├── Carousel/     Splide provider
│       ├── DatePicker/   Flatpickr provider
│       └── ...
└── scss/                 SCSS styles (non-pattern specific)
```

Source lives under `src/scripts` (TypeScript) and `src/scss` (styles). See `src/README.md` for the full directory breakdown and [ARCHITECTURE.md](./ARCHITECTURE.md) for the layering rules between `OSFramework`, `OutSystems`, and `Providers`.

## Development Workflow

### Branching and commits

- Base branch is `dev`. Create your branch from `dev` and keep it rebased/merged up to date.
- Branch name is the JIRA ticket ID, optionally with a suffix: `ROU-12960`, `ROU-12946_v2`.
- Commit messages use `ROU-12345: Short description`. Dependency and small chore commits without a ticket are accepted but PR title rules still apply.
- `release/*` and `merge/*` branches are used by the release automation, not for feature work.

### Running the dev server

```bash
npm run dev                    # all platform targets
npm run dev -- --target O11    # O11 only
npm run dev -- --target ODC    # ODC only
```

Gulp cleans `dist/`, generates the platform SCSS entry files, transpiles TS and SCSS in dev mode (with sourcemaps), then serves `dist/` with browser-sync and watches `src/**/*.ts` and `src/**/*.scss`. The generated `dist/index.html` links the per-platform bundles (`dev.O11.OutSystemsUI.js`, `dev.ODC.OutSystemsUI.css`, etc.).

Every `dev` and `build` starts with `build:tokens`, which first checks that the installed `outsystems-design-tokens` is the version pinned in `package.json` and **fails with a message** when it is not (`installed 2.5.0, package.json pins 2.6.0. Run npm i`). It never installs for you; run `npm i` after a pull or a branch switch that moved the pin. The production CSS carries a second banner line with the tokens version, commit and build date, e.g. `/*! Tokens 2.6.0 • Commit fe093aecc • Built 2026-11-05 14:11 UTC */`.

Platform targets, per-platform file exclusions, and compile-time placeholder tokens are declared in `gulp/ProjectSpecs/DefaultSpecs.js`. Add new platform-specific exclusions there rather than with runtime checks. See `gulp/README.md` for build system details.

### Before opening a PR

1. `npm run build` succeeds (production build for all targets, then `lintfix` + `lint`).
2. `npm run lint` reports zero errors and zero warnings.
3. Public APIs and public config props carry TSDoc comments (`.claude/rules/typescript.md` §7); the jsdoc lint rules are part of the zero-warnings gate.
4. Behavior verified locally in both O11 and ODC when the pattern differs per platform.
5. Committed generated files are fresh: `npm run docs:regen` re-run and the result committed whenever a pattern's configs, API, story or SCSS, a skill mapping table or the tokens pin changed. The PR build runs `npm run docs:check` and fails on any stale file (ROU-13182).

## Building and Testing

| Command                    | Description                                                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run setup`            | Install dependencies and start the dev server                                                                                              |
| `npm run dev`              | Dev build + browser-sync server on port 3000 with file watching                                                                            |
| `npm run build`            | Production build for all platforms, then `lintfix` and `lint`                                                                              |
| `npm run lint`             | ESLint over all `.ts` files                                                                                                                |
| `npm run lintfix`          | ESLint with `--fix`                                                                                                                        |
| `npm run prettier`         | Format all `js`, `ts`, and `css` files                                                                                                     |
| `npm run docs`             | Generate TypeDoc output into `docs/` (then copies `docs-ai/` to its root)                                                                  |
| `npm run docs:ai`          | Regenerate the agent documentation under `docs-ai/` from the source                                                                        |
| `npm run docs:ai:check`    | Fail when the committed `docs-ai/` is stale                                                                                                |
| `npm run docs:ai:types`    | Regenerate the per-pattern `Configs` / `EventName` types (`PatternTypes.ts`)                                                               |
| `npm run docs:ai:blocks`   | Re-export the OML block snapshot from the local `.oml` (see `scripts/docs-ai-generator/README.md`)                                         |
| `npm run docs:ai:test`     | Unit tests of the docs generators and `ParseConfigs` (`tests/*.test.mjs`)                                                                  |
| `npm run docs:regen`       | Production build, then every generator in dependency order (tokens data, CSS API, migration guide and page, `PatternTypes.ts`, `docs-ai/`) |
| `npm run docs:check`       | Drift gate the PR build runs: builds, regenerates, fails when a committed generated file is stale                                          |
| `npm run tokens:update`    | Bump `outsystems-design-tokens` to the latest release (exact pin), then `docs:regen`                                                       |
| `npm run create-osui-scss` | Regenerate the platform SCSS entry files                                                                                                   |
| `npm run update-version`   | Interactive version bump across project files                                                                                              |

### Automated tests

There is no unit test suite in this repository (`run-vitest` is disabled in the build workflow). End-to-end coverage lives in the separate private [outsystems-ui-tests](https://github.com/OutSystems/outsystems-ui-tests) repository (WebDriverIO + Cucumber, Applitools for visual regression).

`pipelines/pr-pipeline.yaml` (Azure DevOps) drives those tests for a PR: it diffs against `origin/dev`, derives Cucumber tags from the changed pattern folders under `src/scripts/OSFramework/OSUI/Pattern`, `src/scripts/OutSystems/OSUI/Patterns`, `src/scripts/Providers/OSUI`, and `src/scss/04-patterns`, then runs the matching functional tests on Chrome and Safari against the PR source branch. Consequence: if a change touches files outside those paths, no E2E tests run — verify manually. Run and debug the suites from the tests repository; see the internal [UI End2End Testing](https://outsystemsrd.atlassian.net/wiki/spaces/EP/pages/1316586046/UI+End2End+Testing) documentation for setup.

## Storybook and Visual Testing (Chromatic)

The repo ships a Storybook that drives the **compiled** library bundle — each story renders a pattern's HTML skeleton and calls its public `Create(id, configs)` API, exactly as OutSystems Service Studio does at runtime.

```bash
npm run build            # prerequisite: Storybook serves the compiled dist/ bundle
npm run storybook        # dev server on http://localhost:6006, opened in the browser
npm run build-storybook  # static build (what CI publishes to Chromatic)
```

### Story convention: one `Playground` per component

Every pattern story file (`stories/*.stories.ts`, and the `Layouts/` group) exports a `Playground` story first. It is the interactive one: its `args` / `argTypes` mirror the block's low-code input parameters as Storybook controls — `name` is the parameter name as shown in ODC Studio (`OptionalConfigs.X` for nested ones), `description` is the parameter's description from the library OML (`docs-ai/llms-blocks.txt`), and story-only knobs say so in their description. The Welcome-page catalogue (`stories/_helpers/PatternCatalogue.tsx`) links every entry to the component's Docs page. The other exports in a file are fixed variations (states, sizes, colours, pinned-open pickers) for review; they disable controls and never duplicate the playground. Which of them Chromatic photographs is decided per story, see "Chromatic snapshots are an allow-list" below.

### Docs pages: `<Name>.mdx` + `_helpers/pattern-docs/`

Every pattern also has a Docs page, `stories/<Name>.mdx`, attached to its stories file with `<Meta of={…Stories} />`. The page is `PatternDocPage` fed by two data files under `stories/_helpers/pattern-docs/`: `<name>-data.ts` (the `PatternDocMeta`: lede, overview, when (not) to use, anatomy tree, low-code properties, events and runtime API, accessibility notes, related patterns, ODC/O11 documentation links, and the `cssApiSlug` that pulls the component's `--osui-*` table from the CSS API manifest) and `<name>-recipes.ts` (ODC Studio steps rendered by `StudioHowTo` under each example as "How to implement"). Each example on the page is a `PdExample` wrapping `<Canvas of={…Stories.X} />`, so the docs stories (`BasicUsage`, `AllSeverities`, …) live in the `.stories.ts` right after `Playground`, with a human `name`, `layout: 'padded'` and `tags: ['docs-example']`; the playground itself is embedded (and tagged) the same way when it is the only example. The tag makes a story docs-only: `main.ts` excludes `docs-example` from the sidebar (the story is still built and reachable by URL; whether Chromatic photographs it is the separate opt-in below), so the sidebar shows Docs, Playground and the variants, like Mobile UI. `main.ts`'s `storySorts` keeps the Docs page first within a component. When the playground is also the page's first example, embed a tagged copy of it (`{ ...Playground, tags: ['docs-example'], name: 'Basic usage' }`, see Carousel) rather than tagging `Playground` itself, or it disappears from the sidebar. A story that spreads a tagged one (`...Playground`) inherits the tag and must reset it with `tags: []` unless it is an example too. Related-pattern and catalogue links use the `<title-slug>--docs` id. Demo-only styling for these stories lives in `.storybook/<pattern>-demos.scss` (imported by `preview.ts`), and the docs chrome in `.storybook/pattern-docs.scss` with its dark-mode block in `docs-dark.scss`.

### Story group: platform Widgets

The `Widgets/` story group covers controls that are **not** part of this library — the platform's React widgets from `@outsystems/runtime-widgets-js`. This repo does **not** depend on those packages: every widget story is a static transcription of the DOM the real widget emits, captured from `@outsystems/runtime-widgets-js@6.25.4` under React 17 and recorded with its provenance in each story's doc comment. See `docs-internal/adr/ADR-0009` for the capture method and the refresh trigger.

`/platform/platform-core.css` — the platform base layer that gives the data-attribute controls (`[data-checkbox]`, `[data-switch]`, `[data-upload]`, …) their structural pseudo-elements — is a tracked, Storybook-only copy at `.storybook/platform/platform-core.css`. It is not part of the library build and nothing in `dist/` reads it.

The upshot: `git clone && npm i && npm run build && npm run build-storybook` produces the **complete** Storybook for anyone — no internal package feed, no Azure login, no scope mapping in `~/.npmrc`. External clones, fork PRs and CI all render the identical story set.

If a widget's platform DOM changes, re-capture rather than hand-editing: the stories are meant to stay faithful to the package, not to be tuned until they look right.

### Sidebar styling (Storybook 11)

The sidebar look (fonts, chevrons, the document / sample icons, the grey highlights) is plain CSS in `.storybook/manager-head.html`, under "Sidebar rows (Storybook 11 tree)". Storybook 11 rebuilt the sidebar as a virtualized tree: a row is `.sidebar-item[role=row]` with `data-level`, `data-nodetype` and `data-has-child-items`, its background is the row's `::before`, and there are no `<a>` rows, no `data-parent-id` and no `.sidebar-subheading`, so rules written for Storybook 10 match nothing. The expanded parents pinned at the top while their children scroll are a separate copy, `[data-testid="sticky-overlay"] button[data-sticky-item-id]`, styled on their own. Storybook's script positions the rows 28px apart, so CSS cannot make them taller: a `height` only makes them overlap. `scripts/patch-storybook-sidebar.mjs` sets that pitch to 34px in the installed Storybook bundle, and the CSS insets the highlight 2px from the top, which gives the 32px rows and 2px gaps of the Storybook 10 sidebar. The `prestorybook` and `prebuild-storybook` npm hooks run it, so it applies locally and in CI, where installs use `--ignore-scripts` (that flag does not stop `npm run` hooks). It does nothing when the bundle is already patched. After a Storybook upgrade it fails, naming the lines it could not find, if the sidebar code changed: update its patterns to the new code (the sidebar files are marked by `//#region src/manager/components/sidebar/…` comments in `node_modules/storybook/dist/manager/sb-manager-chunks/`) and check the sidebar in a local build. To hide a sidebar entry use a manager addon with `api.setFilter`, not `display: none`, which leaves a blank slot. Chromatic never photographs the sidebar, so check a change in a local build, light and dark.

### Chromatic CI

`.github/workflows/chromatic.yaml` publishes the Storybook to [Chromatic](https://www.chromatic.com/) on every PR into (and merge to) the long-living branches. PRs get a visual diff against the base-branch baseline plus a PR comment with the build/preview links; merges auto-accept the new baseline. **Draft PRs are not built**: the job is skipped while a PR is a draft and runs when it is marked ready for review (`ready_for_review` is a trigger), so iterate on a draft freely and convert it when the visual diff should be taken. **PR builds photograph the light mode only.** Add the `chromatic-dark` label to a PR whose change can look different in dark (colors, tokens, borders, shadows, anything theme-related): the label re-runs the build with the dark mode included, and every later push to that PR keeps it. Push builds to `dev` always include dark, so the baseline is complete and a dark regression missed on an unlabelled PR still shows up on the merge build. The workflow passes the decision to `build-storybook` as `STORYBOOK_CHROMATIC_DARK`, which `.storybook/preview.ts` reads; a local `npm run chromatic` includes dark.

**Chromatic snapshots are an allow-list.** `.storybook/preview.ts` sets `chromatic: { disableSnapshot: true }` project-wide, and only a story that opts back in with `parameters: { chromatic: { disableSnapshot: false } }` is photographed (a disabled story is built, reachable and free; Chromatic bills one snapshot per opted-in story per mode: light, plus dark on push builds and labelled PRs). Every story file has **one `Gallery` story per component**, its last export, that tiles its variants, states and pseudo-states (`storybook-addon-pseudo-states` via `data-pseudo` hooks), opted in on that story alone; `Playground` and the Docs-page examples stay for controls and documentation and are not snapshotted. A state that cannot share the canvas gets its own opted-in `Gallery<Something>` story: an overlay that covers the whole page (Lightbox Image `GalleryOpen`) or a device the body class makes global (the layouts' `GalleryTablet` / `GalleryPhone`). Most overlays tile fine inside a frame with `transform: translateZ(0)`, which contains their `position: fixed` (see Sidebar, Notification). Provider patterns keep their `chromatic.delay` on the gallery. When the element to force a state on is generated by `Initialize` or a provider (Rating stars, Splide arrows, noUiSlider handles), the addon's `pseudo` parameter has already run, so the gallery's init adds the addon's own `pseudo-hover` / `pseudo-focus-visible` / `pseudo-focus-within` classes to it instead. A new story file adds its `Gallery`; a new variant goes into the existing gallery, not into a new opted-in story. The agent docs generator ignores the `Gallery*` exports and their gallery-only helpers when it picks a pattern's markup skeleton. Storybook tags cannot drive Chromatic parameters, so this is a parameter, not a tag. See `docs-internal/adr/ADR-0025`.

The job needs no internal infrastructure — the only secret involved is the Chromatic token, and the Chromatic step is skipped (never failed) when it is absent, so fork PRs stay neutral while still proving the public build works. To run Chromatic against your own fork, create a free Chromatic project and run `npx chromatic --project-token=<your-token>` (see `npm run chromatic`).

**The public Storybook has no Gallery stories.** Customers read the Storybook through a Chromatic custom domain that serves the Chromatic branch `public`, not `dev`. `.github/workflows/chromatic-public.yaml` uploads each push to `dev` a second time under that name, built with `STORYBOOK_PUBLIC=true`, and `.storybook/main.ts` then drops every `Gallery*` export from the index (no sidebar entry, no URL). A fix merged to `dev` is public once that run finishes. The upload photographs nothing, so it costs no snapshots. Never embed a `Gallery*` story in a Docs page: the public build would fail on the missing reference. To check what customers will see, run `STORYBOOK_PUBLIC=true npm run build-storybook`. See `docs-internal/adr/ADR-0026`.

**TurboSnap is deliberately OFF.** Every build snapshots every opted-in story. Storybook here loads the **compiled** bundle from `dist/` through `<script>`/`<link>` tags rather than importing it, so nothing under `src/` is in Storybook's module graph — and TurboSnap silently ignores a changed file it cannot trace, which would make a SCSS-only PR (nearly every PR in the theme migration) snapshot nothing and still report green. An `externals` list was tried as a fix and was not enough: it only classifies files already in the changed-file list, and that list itself came back empty against this branch's squash-merged history. A `🛡️ Verify Chromatic actually captured snapshots` step now fails the build whenever the visual surface changed but zero snapshots were taken. **Do not re-enable `onlyChanged` without reading `docs-internal/adr/ADR-0008`** — and note `externals` is only accepted alongside `onlyChanged: true`, so the two must be added or removed together.

## Code Standards

Standards are enforced by the config files below. `.claude/rules/typescript.md` and `.claude/rules/scss.md`
restate them as evergreen guidance for AI-assisted work — keep the two in sync when a config changes.

### TypeScript (`.eslintrc.json`)

Naming (`@typescript-eslint/naming-convention`, error level):

| Selector                             | Format                                          | Underscore |
| ------------------------------------ | ----------------------------------------------- | ---------- |
| Class                                | `StrictPascalCase`                              | —          |
| Exported function                    | `StrictPascalCase`                              | —          |
| Interface                            | `StrictPascalCase`/`UPPER_CASE` with `I` prefix | —          |
| Private property / method            | `strictCamelCase`                               | required   |
| Public / protected property / method | `strictCamelCase`                               | forbidden  |

Class member ordering (`member-ordering`, warn): signature → private fields → protected fields → public fields → constructor → private methods → protected methods → public methods → abstract methods, alphabetical within each group. Explicit accessibility modifiers are required on members other than the constructor.

Also enforced: `no-var`, `no-eval`, `no-extend-native`, `no-cond-assign`, `no-unmodified-loop-condition`, mandatory semicolons, at most one consecutive blank line, and no trailing blank line at EOF.

Compiler settings are in `tsconfig.json`: target `es2017`, module `amd`, comments stripped from output. Strict mode is currently off — do not rely on it to catch null issues.

### Formatting (`.prettierrc.json`)

Tabs with width 4, print width 120, single quotes, semicolons, ES5 trailing commas, `endOfLine: auto`. Run `npm run prettier` before committing; ESLint extends `prettier`, so formatting conflicts are not reported as lint errors.

### SCSS (`.stylelintrc.json`)

Properties in alphabetical order, declaration order `dollar-variables → at-rules → declarations → rules → custom-properties`, max line length 170.

Styling also has an architecture, not just a formatter: read [CSS-ARCHITECTURE.md](./CSS-ARCHITECTURE.md) for the
`--token-*` / `$token-*` design-token layer, the `--osui-{component}-{property}` component CSS API, the theme
invariant, and the logical box model. `src/scss/O11.OutSystemsUI.scss` and `ODC.OutSystemsUI.scss` are generated
on every build — register new partials in `gulp/ProjectSpecs/ScssStructure/*.js` instead of editing them.

### Documentation

- TSDoc on every public API and public config prop: a description, `@param name text` per argument and `@returns text` when a value is returned; types stay in the signature (no `{type}` braces, no `@export` / `@memberof`). The docs generator reads these comments (`.claude/rules/typescript.md` §7).
- Generated files are regenerated, never edited: `npm run docs:regen` rebuilds and runs every generator in dependency order (Storybook token data, CSS API reference, migration guide tables and page, `PatternTypes.ts`, `docs-ai/`); commit the result. `npm run docs:check` is the same check the PR build runs. To refresh the OML block snapshot, drop the module's `.oml` under `scripts/docs-ai-generator/snapshot/local/` and run `npm run docs:ai:blocks` (see `scripts/docs-ai-generator/README.md`).
- Significant design decisions are recorded as ADRs in `docs-internal/adr/` — copy `ADR-0000-Title-of-ADR.md`, number it sequentially, and update the ADR log table in `docs-internal/adr/Readme.md`.

## Pull Request Process

Target `dev`. Three checks gate every PR:

**PR title** (`validate-pr-title.yaml`) must match `^[A-Z][A-Z0-9]*-[0-9]+:?\s\w`, i.e. a JIRA ticket ID followed by a description — `ROU-12960: Add full Flatpickr position options`. Branches whose head ref contains `release/` or `merge/` are skipped. The `+semver:` prefix is not enabled in this repository.

**PR labels** (`validate-pr-labels.yaml`) require at least one of `feature`, `bug`, `bugfix`, `dependencies`, `dependency`, `chore`, and forbid the `do not merge` label. Labels also drive the release version bump:

| Labels                                                                  | SemVer impact           |
| ----------------------------------------------------------------------- | ----------------------- |
| `breaking`, `major`                                                     | Major version (X+1.0.0) |
| `feat`, `feature`, `minor`                                              | Minor version (0.X+1.0) |
| `revert`, `perf`, `test`, `refactor`, `fix`, `bugfix`, `patch`, `chore` | Patch version (0.0.X+1) |
| `ci`, `none`, `docs`, `style`, `skip`                                   | No version change       |

**Build** (`build.yaml`) runs `npm install` and `npm run build` on Node 24 for PRs into `dev`. Its second job, **Check generated files are fresh**, runs `npm run docs:check`: it builds, regenerates every committed generated file and fails when one changed, naming the file and the fix (`npm run docs:regen`, then commit). It blocks merges from day one. SonarCloud analysis is configured (`sonar-project.properties`) but currently disabled in the workflow.

Fill in the template from `.github/pull_request_template.md`: sample page link, what was happening, what was done, test steps, screenshots (animated GIF preferred), and the checklist — including whether the change requires an accompanying OutSystems module or a new sample page.

Review: `.github/CODEOWNERS` assigns `@OutSystems/rd-ui-components` to the whole repository; PRs need approval from 2 team members.

Workflows prefixed `template-` are vendored copies of shared reusable workflows (see `.github/workflows/README.md`). Do not edit them directly.

## Releases

### Dev build (`dev-latest`)

`dev-build.yaml` runs on every push to `dev` (merge commits whose message holds `[skip ci]` are skipped). It installs from the exact pins, runs `npm run build:osui`, and replaces the files of one rolling GitHub **pre-release** tagged `dev-latest`, titled "Dev build (unreleased)":

| File                                                                               | Source                                        |
| ---------------------------------------------------------------------------------- | --------------------------------------------- |
| `O11.OutSystemsUI.css` / `.js` / `.d.ts`, `ODC.OutSystemsUI.css` / `.js` / `.d.ts` | `dist/`                                       |
| `Classic.O11.OutSystemsUI.css`, `Classic.ODC.OutSystemsUI.css`                     | `classic-theme/` (committed snapshot, copied) |

**The O11 and ODC modules are updated only from these files, never from a local build.** The URLs never change: `https://github.com/OutSystems/outsystems-ui/releases/download/dev-latest/<file>`. The second banner line of each new-theme CSS file and the release notes name the tokens version, commit and build date. A manual run from another branch builds and keeps the files as a run artifact, without touching `dev-latest`. It is not a release: the release-candidate flow below is unchanged. See ADR-0021.

### Release candidates and releases

Releases are manual `workflow_dispatch` GitHub Actions:

- `pre-release.yaml` — creates a release candidate branch and version (inputs: new version, release date, optional next dev version).
- `release.yaml` — promotes a release candidate to latest and optionally deletes the `rc*` branch.
- `create-n-deploy-npm.yaml` / `create-n-deploy-docs.yaml` — publish the npm package and the TypeDoc site for a release tag (`vX.Y.Z`, must match `package.json`). Run them from `dev`. See ADR-0023.

Dependabot opens grouped weekly minor/patch npm PRs labeled `chore`; major upgrades and `*outsystems*` packages are ignored and must be bumped by hand. Bump the design tokens with `npm run tokens:update` (exact pin, then `docs:regen`); refresh the OML block snapshot with `npm run docs:ai:blocks`. Both stay manual.

## Getting Help

- Trusted Committers: [UI Components team member on support rotation](mailto:rd.uicomponents.team@outsystems.com)
- Internal Slack: `#rd-uicomponents-contributors`, business days 2PM-3PM PT

## Additional Resources

- [OutSystems UI Website](https://outsystems-ui.outsystems.com/) — live demos
- [TypeDoc API reference](https://outsystems-ui-docs.github.io/)
- [Pattern documentation](https://success.outsystems.com/Documentation/11/Developing_an_Application/Design_UI/Patterns)
- Forge: [O11](https://www.outsystems.com/forge/component-overview/1385/outsystems-ui-o11) · [ODC](https://www.outsystems.com/forge/component-overview/15931/outsystems-ui-odc) · [npm package](https://www.npmjs.com/package/outsystems-ui)

## License

This repository belongs to OutSystems. See [LICENSE](LICENSE).
