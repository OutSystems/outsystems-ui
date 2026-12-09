<!-- This ADR records how the public Storybook leaves out the Gallery visual-test stories while staying on `dev`, and why neither a git branch nor `main` was used -->

# ADR-0026: The public Storybook is a second `dev` upload without the Gallery stories

## Status

Accepted. Implemented in ROU-13257: the indexer filter in `.storybook/main.ts` and `.github/workflows/chromatic-public.yaml`. The custom domain is moved to the Chromatic branch `public` by hand in the Chromatic project settings, after the first run of the new workflow.

## Context

Customers read the Storybook through a Chromatic custom domain. Chromatic serves a custom domain from the latest build of one branch, and that branch was `dev`.

ADR-0025 added 96 `Gallery*` stories, one or a few per component. They tile every variant, state and pseudo-state on one canvas for Chromatic to photograph, and they are the only stories it photographs. They are test fixtures, not documentation, and they should not be public.

Three facts constrain the options:

- **The Gallery stories cannot leave the `dev` builds.** `dev` is the baseline every PR is compared against. Without the galleries, Chromatic captures nothing.
- **A file glob cannot drop them.** Each one is an export in the same file as the component's public stories (88 files).
- **The public site must follow `dev`.** A documentation fix has to go live once it is merged to `dev`, without a release or a merge into another branch.

runtime-mobile-widgets-js (mobileui.outsystems.com) solved a similar problem differently. Its test stories live in separate `*.dev.stories.tsx` files, and `STORYBOOK_BUILD=true` leaves them out of every built Storybook, including its PR Chromatic builds. The custom domain points at a `public-doc` git branch, refreshed by PR from `main` at each release and published by a manual workflow.

## Decision Drivers

- Remove the Gallery stories from the public site, not only from its sidebar.
- Keep the Chromatic test builds and their baseline unchanged.
- A fix merged to `dev` is public without another merge.
- No branch to keep in sync by hand.

## Considered Options

- **Copy Mobile UI: `*.dev.stories.ts` files, excluded from every build**
    - Pros: a plain glob, no experimental API.
    - Cons: Chromatic would photograph nothing, since the galleries are the only opted-in stories. It also means splitting 88 files.
- **Hide the Gallery stories from the sidebar in every built Storybook**
    - Pros: no extra upload and no Chromatic setting to change.
    - Cons: the stories stay public by URL and in `index.json`, and the team loses them in the PR preview sidebar too.
- **A `public-doc` git branch, as in Mobile UI**
    - Pros: the public site can lag `dev` on purpose, for example to hold back docs for an unreleased feature.
    - Cons: it does not remove the galleries by itself, so the filter below is still needed. Every fix needs a second merge. In Mobile UI, fixes merged straight into `public-doc` were overwritten by the next snapshot, and the sync process was never documented.
- **Point the domain at `main`**
    - Pros: `main` already moves only at release, so no new branch is needed.
    - Cons: a documentation fix waits for the next release.
- **A second upload of each `dev` commit under the Chromatic branch name `public`, built without the Gallery stories**
    - Pros: the galleries are gone from the public index, and the test builds are untouched. A fix merged to `dev` is public within minutes. There is no git branch to sync. The upload photographs nothing, so it costs no snapshots.
    - Cons: one more Storybook build (a few CI minutes) per push to `dev`. It relies on `experimental_indexers`, an experimental Storybook API.

## Decision Outcome

Chosen option: the second upload under `public`. It is the only option that meets all four drivers.

Implemented:

- `.storybook/main.ts` wraps the indexers when `STORYBOOK_PUBLIC=true` and drops every story entry whose export name starts with `Gallery`. That is the same naming convention `preview.ts` and ADR-0025 already rely on. Docs pages are unaffected: in a test build, the index went from 467 entries to 371, all 96 removed were Gallery stories, and all 78 Docs pages stayed.
- `.github/workflows/chromatic-public.yaml` runs on every push to `dev`, and on demand. It builds with `STORYBOOK_PUBLIC=true` and uploads with `branchName: public`. It does not copy the capture guard from `chromatic.yaml`, because capturing nothing is expected here.
- `chromatic.yaml` is unchanged and still builds the full Storybook for PRs and for the `dev` baseline.

Positive consequences:

- The public site has no visual-test fixtures, not even by URL.
- Fixes to docs and stories go live on merge to `dev`, as before.
- If the public site ever needs to lag `dev`, the same workflow can build from a branch instead. Nothing else changes.

Negative consequences:

- A Docs page can never embed a `Gallery*` story. The public build would fail on the missing reference, which at least makes the mistake loud.
- If a Storybook upgrade changes `experimental_indexers`, the galleries reappear on the public site. Nothing else breaks.
- The public site still shows unreleased work merged to `dev`, as it did before this change.

## Links

- ADR-0025 (the Gallery stories and the snapshot allow-list), ADR-0004 (Chromatic on a long-living branch).
- ROU-13257.
- runtime-mobile-widgets-js: `.storybook/main.ts` (`STORYBOOK_BUILD`) and `.github/workflows/chromatic-production.yaml` (`public-doc`).
- Storybook: [Indexers](https://storybook.js.org/docs/api/main-config/main-config-indexers). Chromatic: [Custom domain](https://www.chromatic.com/docs/custom-domain/).

## Date

2026-12-09
