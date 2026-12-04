<!-- This ADR records why Chromatic snapshots became an opt-in allow-list, why each component converges to one gallery story, why draft PRs are not built, and which cheaper-looking levers were rejected -->

# ADR-0025: Chromatic snapshots are an allow-list of gallery stories

## Status

Accepted — implemented (ROU-13257): the allow-list, the draft-PR skip, the Tabs pilot and the gallery rollout across every story file. 96 of 389 stories are opted in: 192 snapshots per push build instead of 726, and 96 per PR build unless the PR carries the `chromatic-dark` label. The TurboSnap options in §C are deferred.

## Context

Every Chromatic build of this Storybook photographed every story: 363 snapshot-enabled stories × 2 modes (`new`, `new dark`) = 726 snapshots per build. The count was 144 on 2026-10-15 and multiplied by five when the Docs-page example stories (ROU-13113) and the dark mode (2026-10-30) landed. November 2026 ran 111 builds, about 80k snapshots, against the 35k a Starter plan includes.

Where the builds came from (workflow history 2026-10-15 to 2026-12-01):

| Measure                          | Value                               |
| :------------------------------- | :---------------------------------- |
| Chromatic builds in November     | 111 (about 80k snapshots)           |
| PR runs over the period          | 235 across 66 branches, 3.6 per PR  |
| Largest single PR branch         | 30 runs (ROU-13113)                 |
| Push-to-dev baseline runs        | 60                                  |

Three things shape the options:

- **TurboSnap is off and is not the driver.** ADR-0008 §A switched it off after build #31 captured nothing and reported green. Stories load the compiled bundle from `dist/` through `preview-head.html`, so nothing under `src/` is in Storybook's module graph; bare TurboSnap traces a framework change to zero stories. Re-enabling it with `externals` is feasible now that the capture guard exists, but of 57 merges to `dev` since 2026-10-15 only 18 touched nothing under `src/`, and several of those touched `.storybook/`, which forces a full build anyway. Realistic saving: 10 to 15%.
- **Chromatic bills per story per mode**, and a story with `chromatic.disableSnapshot: true` is built and reachable but billed at zero. `onlyStoryNames` is not a substitute: the excluded stories still bill at 0.2. Snapshot height is not a lever either: `.chromatic-ignore`, `ignoreSelectors` and `data-chromatic="ignore"` still capture and bill.
- **Storybook tags cannot drive Chromatic parameters.** A `snapshot` tag would be a label with no effect on the bill; only a parameter changes what Chromatic captures.

The proposal that holds (Nuno Costa, #osui, 2026-12-02) is to fold each component's variants, states and pseudo-states into one gallery story and photograph only those. The repo was part-way there: eleven files already exported a `States` story, `AllVariants` / `AllSeverities` / `AllProviders` existed, and `storybook-addon-pseudo-states` was wired and used through `data-pseudo` hooks in ten files.

## Decision Drivers

- The monthly bill has to fit the plan without losing coverage of a component's states.
- A green check must still mean the relevant stories were compared (ADR-0004, ADR-0008): no lever may reintroduce a silent no-op build.
- The switch must not move the baseline: the first build after it has to capture the same 726 so reviewers can trust every later diff.
- The rewrite spans 88 story files, so the baseline must stay reviewable: one commit per component, each gallery checked in light and dark before it is opted in.
- Dark mode found real regressions before merge (ROU-13201); halving the bill by dropping it from PR builds is a coverage trade, not a free saving.

## Considered Options

### A. What to photograph

- **Option 1: keep photographing every story** — Pros: finest diff granularity, nothing to rewrite. Cons: 726 snapshots per build, over plan every month; the Docs-page examples are documentation, not coverage, yet they are more than half the bill.
- **Option 2: drop the Docs-page examples (`docs-example`) from snapshots** — Pros: one parameter on 195 stories. Cons: before galleries exist those examples *are* the real coverage (Playground is single-state), so this trades the bill for blind spots; saving is zero once galleries land.
- **Option 3: project-wide `disableSnapshot: true` with a per-story opt-in, converging on one `Gallery` story per component** — Pros: the bill becomes the opted-in set × modes (88 galleries would be 176 per build; the realistic floor, with overlay and phone-frame patterns needing two to four stories each, is about 120 stories, 240 per build, a 65 to 75% cut); Playground and the Docs-page examples stay in Storybook for controls and documentation; every component's states and pseudo-states sit on one canvas, so coverage grows where the gallery adds pseudo-states the old variants lacked (74 files had none). Cons: diff granularity drops to one image per component (Chromatic still highlights the changed region); 84 files to rewrite.
- **Option 4: `onlyStoryNames` / a `visual` tag** — Pros: no story rewrite. Cons: `onlyStoryNames` still bills omitted stories at 0.2 and Chromatic may mark them as removed; a tag changes nothing on the bill. Rejected.

### B. How many builds

- **Option 1: build every PR event** — Cons: a third of PR builds were pushes to drafts still being iterated on, each billing a full set.
- **Option 2: skip the job on draft PRs, add `ready_for_review` as a trigger** — Pros: one job-level `if`; marking a draft ready runs the build that was skipped without another push; the job is not a required status check, so a skipped job does not block the PR. Cons: a draft gets no visual diff until it is marked ready.
- **Option 3: run only when a PR carries a `visual` label** — Same saving, a new habit to adopt and a label to forget. Not taken; can be revisited if drafts are not used.
- **Dark mode only on push-to-dev builds** — halves PR snapshots but surfaces dark regressions after merge, the very thing ROU-13201 was fixing.
- **Dark mode on push builds, and on a PR only when it carries the `chromatic-dark` label** — Pros: the same halving for the PRs that cannot change dark; the author opts a theme-sensitive PR in, and adding the label re-runs the build (`labeled` trigger) without another push; the `dev` baseline keeps both modes, so the label always compares against a complete dark baseline and an unlabelled PR's dark regression still shows on the merge build. Cons: a forgotten label moves that discovery to after merge; one more habit. **Chosen.**

### C. TurboSnap

- **Re-enable `onlyChanged` with `externals: [src/**, gulp/**, classic-theme/**, scripts/**, docs-ai/**, .storybook/platform/**]`** — Pros: the capture guard now catches the silent-green case ADR-0008 found. Cons: 10 to 15% at most; the `pull_request` merge-ref checkout that produced an empty changed-file list is unchanged; ten builds of warm-up; `externals` must also list the `staticDirs`, which Chromatic does not auto-detect. **Deferred** until A3 has landed and the volume is known.
- **Coverage-derived dependencies** (Nuno Costa, #osui, 2026-12-02): open every story in Playwright with CSS coverage, map the used rules through source maps to SCSS files, and generate one small module per story importing them with `?raw`, so TurboSnap traces framework changes precisely. Of 55 merges since 2026-10-15, 31 touched one pattern's files only; on such a PR TurboSnap would capture that pattern's gallery and copy the rest at 0.2. Compounds with A3 to roughly 50 billed snapshots per PR build. Cons: a 1 to 2 day spike must settle the unknowns first: the production CSS has no source maps (`gulp/Tasks/ScssTranspile.js` writes them for dev only); a deleted rule is invisible at HEAD unless the generated mapping is committed and drift-gated; TypeScript changes are not CSS coverage and need a directory-convention mapping like `pipelines/pr-pipeline.yaml`'s; `?raw` module ids need checking against the Vite stats; and an under-capture guard is needed beyond the zero-capture one. **Deferred** to after the rollout, as a spike, with the committed-mapping design preferred.

## Decision Outcome

**A → Option 3. B → Option 2, with the dark mode behind the `chromatic-dark` label on PR builds. C → deferred.**

Implemented:

- `.storybook/preview.ts` sets `parameters.chromatic.disableSnapshot: true` project-wide, next to the two modes. A story is photographed only with `parameters: { chromatic: { disableSnapshot: false } }`.
- The switch PR opts every story file in at the `meta` level (one line per file, marked with a comment), so the first build after the switch captures the same 726 and the baseline is unchanged. Video's three already-disabled stories keep their story-level `true`, which wins over the meta.
- Tabs is the pilot: `VerticalPosition` and `States` are folded with the orientation and justify variants into one `Gallery` story that tiles the header states (default, hover, active, keyboard focus, disabled, the hover and focus forced through `storybook-addon-pseudo-states`), justified headers, and both vertical positions. Only `Gallery` opts in; the meta-level opt-in is removed from that file. `Playground`, `BasicUsage`, `StartingTab`, `Orientation` and `JustifyHeaders` remain for controls and the Docs page.
- `.github/workflows/chromatic.yaml`: the job carries `if: ${{ !github.event.pull_request.draft }}` and `ready_for_review` is a `pull_request` trigger.
- Dark mode is label-gated on PRs: the workflow sets `STORYBOOK_CHROMATIC_DARK` (`true` on push and `workflow_dispatch` and on a PR labelled `chromatic-dark`, `false` otherwise) and `.storybook/preview.ts` drops the `new dark` mode only on an explicit `false`, so local runs keep it. `labeled` is a trigger; the job `if` ignores every other label, and such an event gets its own concurrency group so it cannot cancel a real build in progress. The PR comment says whether dark was included.
- `CONTRIBUTING.md` records the convention; `.storybook/main.ts`'s comment no longer claims `docs-example` stories are snapshotted.

The rollout then converted the other 87 story files the same way, on the same branch, one commit per component:

- Every file has one `Gallery` story, its last export, and the meta-level opt-in is gone. Old variant stories were deleted only when the gallery covers them, they are not `Playground` or a Docs-page example, and nothing references them; the `States` stories that Docs pages embed (Button Loading, the three Dropdowns) stay.
- **Fewer extra stories than planned.** The plan expected two to four stories for each overlay and phone-frame pattern. A frame with `transform: translateZ(0)` contains a `position: fixed` panel, so Sidebar, Bottom Sheet, Action Sheet, Notification, Tooltip, Floating Actions and the open picker and dropdown lists tile on one canvas. Eight extra stories remain: Lightbox Image `GalleryOpen` (its overlay covers the page), and `GalleryTablet` / `GalleryPhone` for the Layout, Side Menu and Top Menu layouts plus `GalleryPhone` for Layout Blank, because the device is a body class shared by the whole canvas.
- **Pseudo-states** were added wherever the compiled CSS has a `:hover`, `:active` or `:focus-*` rule (step 5 of the plan). Where the element is created by `Initialize` or by a provider after the addon has applied its `pseudo` parameter (Rating's stars, Splide's arrows and dots, noUiSlider's handles), the gallery's init adds the addon's own `pseudo-*` classes; the addon's rewritten stylesheet then styles them from the compiled CSS. This depends on the addon's internal class names.
- **Not forced:** Virtual Select highlights the hovered option with a `focused` class set from JS, not `:hover`, so the Dropdown galleries show no option hover.
- The agent docs generator (`scripts/docs-ai-generator/lib/markup.mjs`) skips the `Gallery*` exports and the helpers only they reference when it picks a pattern's markup skeleton: a gallery's markup is the snapshot board, not the DOM an agent must emit.

ADR-0008's capture guard still keeps every PR honest: a file whose opt-in was dropped by mistake makes a `src/` change capture nothing and fails the build.

Positive consequences:

- The bill drops with every converted file and ends at about a third of today's, inside the plan at November's volume.
- A component's whole state space is on one canvas, in light and dark, so a reviewer sees it at once and a regression anywhere in the component flags its gallery.
- Draft iterations stop billing; marking a PR ready is the moment the diff is taken.

Negative consequences:

- One image per component: a single changed cell flags the whole gallery, and the reviewer reads the highlighted region to find it.
- A new story is not photographed unless its author opts it in; the convention in `CONTRIBUTING.md` and the capture guard are the two defences.
- A draft PR has no visual diff until it is marked ready.

## Links

- Supersedes nothing; extends ADR-0004 (Chromatic on a long-living branch) and leaves ADR-0008 §A (TurboSnap off, capture guard) in force. Section C above is where a later ADR would supersede ADR-0008 §A.
- ROU-13257 (under epic ROU-13112, UI Components testing strategy review) and the analysis it links: "Chromatic Cost Reduction Plan".
- Slack, #osui, 2026-12-02: Nuno Fialho on TurboSnap and the module graph; Nuno Costa on gallery stories and snapshot labels, and on coverage-derived dependencies.
- Chromatic docs: [Billing](https://www.chromatic.com/docs/billing/), [Modes](https://www.chromatic.com/docs/modes/), [TurboSnap](https://www.chromatic.com/docs/turbosnap/).

## Date

2026-12-03 (rollout completed 2026-12-04)
