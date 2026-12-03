# ADR-0024: Dropdown Server Side phone balloon clears the top safe area

## Status

Accepted (implemented in PR #1375)

## Context

On phones, Dropdown Server Side opens as a full-screen balloon (`.phone .osui-dropdown-serverside__balloon`,
`position: fixed`, `top: 0`, `min-height: 100vh` when opened). Its container sat `5vh` below the top of the
screen (`$balloonMobileTopMargin`) and was capped at `90vh - 5vh - var(--header-size)`.

ROU-13249 reported that in native apps on iPhones with a Dynamic Island the top of the balloon, including the
search input, was cut off by the island. The cause is that neither the margin nor the caps accounted for the
device's top safe-area inset. The island's inset is 59px and `5vh` is only about 42.6px on an 852px-tall
screen, so the container started under the island. Any top inset larger than 5vh has the same gap, for
example notched iPhones and Android apps that draw under the status bar.

This is not a 3.x regression. The `5vh` margin dates from ROU-3469 (2022), and nothing had ever added the
inset. Dynamic Island devices made it visible.

The constraints that shaped the fix:

-   The safe-area insets come from different sources per platform. iOS uses `env(safe-area-inset-top)` and the
    injected `--safe-area-inset-top`, read through `--os-safe-area-top` (`safe-area(top)` in
    `00-abstract/_mixins.scss`). Android uses `--status-bar-height` and `--safe-area-inset-top`
    (`android-safe-area-top()`).
-   When the Dropdown is inside a Bottom Sheet, Notification or Sidebar, the balloon is moved out of
    `.osui-dropdown-serverside` into the screen's `.content` and gets `osui-dropdown-serverside--at-content`
    (ROU-11549). That variant had its own margin, `--ballon-top-margin-value` (header + header-content + 5vw
    in portrait, 10px in landscape), meant to place it under the header. The moved balloon is still fixed to
    the viewport (`.content` has no transform), so it is subject to the same inset as the page balloon.
-   Several height caps override each other by specificity: base, Android, Android landscape, landscape (50vh),
    landscape with no search (90vh), no search (`--viewport-height` with the `100vh`/`100dvh` pair from
    ROU-13244), and the iOS focused-search cap built on `100vw`.
-   `.claude/rules/scss.md` §15 makes `margin-block-start` the default. It also says every declaration that
    reads a `--os-safe-area-*` value stays physical, and that component CSS API names carry the axis, not the
    side.
-   The classic-theme snapshots (`classic-theme/*.css`) must receive the same rules by hand, without tokens.

## Decision Drivers

-   The container must start below the top inset on every phone, iOS and Android, native and browser.
-   The bottom edge of the balloon must not move. Whatever is added to the top margin is taken off the cap.
-   Apps must be able to override the inset per app without touching component rules (the theme invariant).
-   Every container (page, Popup, Tabs, Bottom Sheet, Notification, Sidebar) places the balloon the same way.
-   No JavaScript and no runtime platform branches: platform differences stay in CSS scopes (`.ios`, `.android`).

## Considered Options

-   Option 1: write `var(--os-safe-area-top)` straight into each margin and cap
    -   Pros: smallest diff.
    -   Cons: wrong on Android, which needs `android-safe-area-top()`, so every declaration would need an
        Android copy. Nothing for an app to override.
-   Option 2: compute the offset in TypeScript and set it inline when the balloon opens
    -   Pros: could measure the real header and inset.
    -   Cons: a runtime change for a styling problem. It duplicates what the safe-area variables already
        provide and adds work to the open path. The same platform split is still needed.
-   Option 3: a component CSS API variable for the inset, with a default per platform (chosen)
    -   Pros: one knob that every margin and cap reads. The platform difference lives in one override. Apps can
        override it.
    -   Cons: one more public variable, and its default must reach the moved balloon, which is outside the
        pattern root. Since the fifth review the default is the `var()` fallback of a private copy on the
        balloon rather than a declaration of the public variable, so it no longer shadows an app value; this
        departs from the repository's CSS API convention (see the fifth review).
-   Option 4: pad the balloon instead of the container
    -   Pros: one declaration.
    -   Cons: the balloon is the full-screen backdrop, so padding it shifts the vertical centring and the
        `--at-content` layout. Every cap would still need the inset.

## Decision Outcome

Chosen option: "Option 3", because it is the only one that covers both platforms with one value, keeps the
bottom edge where it was, and gives apps a single override point. Since the fifth review the public
variable is never declared: the balloon reads it through a private copy,
`--_osui-dropdown-ss-balloon-safe-area-top: var(--osui-dropdown-ss-balloon-safe-area-top, <platform default>)`,
so an app can set it on `:root` or on any ancestor of the balloon, with no specificity requirement on
Android. This is a deliberate exception to `.claude/rules/scss.md` §3 (defaults declared on the component
root). The value must be a length (`0px`, not `0`), because every phone margin, and every cap that subtracts
the top margin or is a landscape `90vh` cap, reads it inside a `calc()`.

### The fix (commit `9c049825b`)

-   New component CSS API variable `--osui-dropdown-ss-balloon-safe-area-top`:
    -   `var(--os-safe-area-top)` on `.phone .osui-dropdown-serverside__balloon`.
    -   `max(var(--status-bar-height, 0px), var(--safe-area-inset-top, 0px))` on
        `.phone.android .osui-dropdown-serverside__balloon`, the same expression as `android-safe-area-top()`.
    -   It is declared on the balloon, not the component root. The balloon is moved out of
        `.osui-dropdown-serverside` inside a Bottom Sheet, Notification or Sidebar, so a root default would not
        reach it.
    -   The fifth review keeps both values but turns them into the fallbacks of a private copy (see below).
-   The container's `margin-top` becomes `calc(5vh + var(--osui-dropdown-ss-balloon-safe-area-top))` on the
    base and no-search containers.
-   Every phone cap that subtracted the 5vh also subtracts the inset: base, Android, iOS focused search, and both
    no-search `100vh`/`100dvh` lines. The bottom edge therefore stays where it was.
-   The margins are written as physical `margin-top`, which §15 requires for declarations that read a
    safe-area inset.
-   Ported to both classic-theme bundles, with an entry under "Hand-applied ports" in `classic-theme/README.md`.
    Agent docs (`docs-ai/`) and the Storybook CSS API manifest were regenerated.

### First review (commit `115d867b1`)

-   The `--at-content` container uses physical `margin-top` too. A logical `margin-block-start` next to the
    sibling `margin-top` rules would only win by source order.
-   The portrait `--at-content` container gets its own cap without the inset, `calc(90vh - 5vh - header)`.
    It is portrait only, so the landscape `50vh` cap still applies.
-   Both landscape `90vh` caps (Android, and no search) subtract the inset.
-   The no-search container gets `-servicestudio-margin-top: initial`, so the Service Studio phone preview
    shows no top margin.
-   The Android value is written out as plain CSS instead of calling the SCSS function, so the CSS API
    manifest records a CSS value. A comment says to keep it in sync with `android-safe-area-top()`.
-   A comment explains why the default is declared on the balloon.

### Second review (commits `0bb30cf3f` and `be1716cc5`)

-   iOS focused search inside a Bottom Sheet, Notification or Sidebar: the cap subtracts the variant's own
    margin, `calc(100vw - var(--ballon-top-margin-value) - var(--header-size))`, instead of 5vh. The list
    now ends at `100vw - header`, like every other balloon.
-   Both iOS focused-search caps are scoped to `.phone.ios.portrait`. The `100vw` cap stands in for the space
    above the keyboard, which only works in portrait. In landscape `100vw` is the long side, so the cap was
    taller than the screen (about 746px on an 844×390 screen) and overrode the landscape `50vh` cap. Landscape
    now uses that `50vh` cap.

### One offset for every container (commit `216fa653c`)

Device screenshots after the second review showed three different balloon tops on the same phone: about
102pt on a page and inside a Popup (`5vh + inset`), about 135pt inside a Bottom Sheet on a screen whose
`.header-top-content` has content, and about 75pt inside a Bottom Sheet on the runtime's Home screen. The last
two are the `--at-content` margin: `--header-size-content` is written by `LayoutPrivateBodyCssVars` from the
measured height of `.header-top-content`, which is `0px` on the Home screen (confirmed on the runtime), so the
balloon sat on the lower half of the native header (56px + 59px inset). Its margin had no inset at all.

-   `--ballon-top-margin-value` is now declared once, on
    `.phone .osui-dropdown-serverside--at-content .osui-dropdown-serverside__balloon-container`, as
    `calc(5vh + var(--osui-dropdown-ss-balloon-safe-area-top))`: the same offset as the page balloon, in
    both orientations.
-   Removed: the portrait `--at-content` margin (header + header-content + 5vw) and its `85vh - header` cap,
    the landscape `--at-content` margin (`10px`), and the iOS focused-search `--at-content` cap variant. With
    the same margin, the page caps are right for the moved balloon too.
-   The moved balloon's `align-items: flex-start`, open animation (`translateY(0.5 * margin)`) and
    `100vh - 2 * margin` content cap are unchanged; they read the same variable.
-   No TypeScript change: the move into `.content` (ROU-11549) still happens, only the styling of the moved
    balloon changed. Popup and Tabs were never moved and already used the page rule.
-   Ported to both classic-theme bundles; `classic-theme/README.md` updated.

### Dev merge (commits `a46a3fa51` and `6175bc66f`)

-   `dev` moved to v3.1.1 while the PR was open. Its version bump left the version header of the generated
    entry files `src/scss/O11.OutSystemsUI.scss` and `ODC.OutSystemsUI.scss` at 3.1.0, so the "Check generated
    files are fresh" job (`npm run docs:check`) failed on every PR into `dev`, this one included.
-   `dev` was merged into the branch (`a46a3fa51`). The merge was clean and brought in only the version bump.
-   The entry files were regenerated with `npm run build` (`6175bc66f`), never edited by hand. The only change
    is the header line, 3.1.0 → 3.1.1. Nothing in this fix changed.

### Third review (after the unification)

A `/code-review` at medium effort over the PR diff found no correctness issue. Seven notes, none applied:

-   New: inside a Bottom Sheet, Notification or Sidebar the balloon now overlaps the header on screens whose
    `.header-top-content` has a real height, where it used to sit below it. This is the trade-off of one
    offset for every container (see the negative consequences) and still needs a device check.
-   New: the at-content offset has no automated coverage; the E2E suite never opens the dropdown inside a
    Bottom Sheet on a phone. A scenario for it would live in `outsystems-ui-tests`.
-   Pre-existing: with search, landscape is capped at `50vh` on iOS but `90vh - inset` on Android
    (`.phone.android.landscape` outranks `.phone.landscape`). This fix only added the inset to the Android cap.
-   Already noted and skipped in earlier reviews: the manifest default, the duplicated Android expression, the
    repeated `-servicestudio-margin-top: initial`, and the `-top` name (all listed below).

### Fourth review (commits `975fa2c87`, `420c26a70` and `57c92b782`)

A reviewer confirmed the fix and raised one main point: the variable's default is declared on the balloon,
so a value set on `:root`, on the pattern root or on a Bottom Sheet never reaches it. The alternative offered
was an undeclared public variable read through a private one with a per-platform fallback.

-   Kept the declaration on the balloon, as every `--osui-*` variable does (`.claude/rules/scss.md` §3);
    the alternative would also drop the variable from the generated CSS API manifest, which only finds
    `--osui-*:` declarations. Documented the override selector and the length requirement at the
    declaration, here, and in the rules, which now record this variable's two exceptions. Reversed in the
    fifth review.
-   Moved the `.phone.android` declaration after the generic one so the Storybook CSS API page shows the
    real default. Same cascade: `.phone.android` is the more specific selector. Ported to both classic
    bundles.
-   SonarCloud then reported the second `&.android { }` block under `.phone` as a duplicate selector
    (css:S4666; the Quality Gate still passed). Merging it into the first block would put the Android
    declaration back before the generic one, so it is written as one nested selector,
    `&.android .osui-dropdown-serverside__balloon { }`. The compiled CSS is the same declaration on one
    line; the browser check confirmed Android reads `--status-bar-height` and iOS does not.
-   Status set to Accepted in the PR itself, so the index is right once it merges.
-   Not changed: the Android expression keeps the `android-safe-area-top()` form (no `env()` read; an
    edge-to-edge Android browser without an injected inset variable gets 0), matching the native layouts.
    The header overlap inside Bottom Sheet, Notification and Sidebar stays the accepted trade-off and still
    needs a physical-device check on a screen with a non-empty `.header-top-content`.

### Fifth review: the fourth-review decision reversed

The reviewer repeated the point after the fourth review: a value set on `:root` or on the pattern root never
reaches the balloon. The owner decided to take the reviewer's alternative after all, accepting the exception
to the CSS API convention.

-   The public `--osui-dropdown-ss-balloon-safe-area-top` is no longer declared anywhere. The balloon declares a
    private copy that reads it with the platform default as the fallback:
    -   `.phone .osui-dropdown-serverside__balloon`:
        `--_osui-dropdown-ss-balloon-safe-area-top: var(--osui-dropdown-ss-balloon-safe-area-top, var(--os-safe-area-top))`.
    -   `.phone.android .osui-dropdown-serverside__balloon`: the same, with `#{android-safe-area-top()}` as the
        fallback, which compiles to `max(var(--status-bar-height, 0px), var(--safe-area-inset-top, 0px))`. The
        SCSS now calls the function instead of copying its expression (the first review's reason, a CSS value
        in the manifest, no longer applied: the manifest only records the generic copy). The classic bundles
        keep the compiled expression.
-   All ten reads use the private copy: the base, no-search and `--at-content` margins (the last through
    `--ballon-top-margin-value`), and the base, Android, Android landscape, landscape no-search, iOS focused
    search and both no-search `100vh`/`100dvh` caps.
-   One private declaration per platform rather than `var(--osui-…, <default>)` at every read: the default
    would otherwise be repeated ten times, and Android would need its own copy of every rule.
-   The generated CSS API docs keep the variable. `scripts/generate-css-api-reference.mjs` and the docs-ai
    `knobsOf` only found `--osui-*:` declarations, so the variable would have dropped out of the Storybook CSS
    API page, `docs-ai/llms-patterns.txt` and `docs-ai/llms-tokens.txt`. Both now also read a private copy of
    the exact form `--_osui-x: var(--osui-x, <default>)` as the knob `--osui-x` with that default, through one
    shared, dependency-free helper, `scripts/lib/css-api-knob.mjs`. The private name must match the public one
    and the whole value must be that one `var()`, so no other declaration is taken for a knob. Regenerated,
    `stories/_helpers/css-api-manifest.ts` and every `docs-ai/` file are byte-identical to the fourth review.
-   Line breaks do not matter. Sass keeps the line breaks inside a custom property value, and the repository's
    Prettier (format on save) wraps both copies, so `knobsOf` reads the compiled CSS by declaration with
    postcss rather than line by line; the CSS API generator already split the SCSS source on `;`. A first
    version read line by line and needed `// prettier-ignore` on both copies; the review replaced that.
-   Tests: `tests/css-api-knob.test.mjs` covers the helper (including the declarations it must ignore) and
    asserts that the committed manifest has exactly one entry, under `.phone`, with the generic default;
    `tests/ai-docs.test.mjs` checks that both AI documents list the variable, from the wrapped compiled CSS,
    and no `--_osui-*` name. With the helper disabled, the manifest falls to 637 properties and three of the
    four tests fail. No CI workflow runs these tests (`npm run docs:ai:test`); CI runs only `docs:check`.
-   Ported to both classic bundles; `.claude/rules/scss.md` (§3 and §8), `CSS-ARCHITECTURE.md` §4, the
    classic-theme skill (the private copy is the one fallback chain a port keeps), `classic-theme/README.md`,
    the Dropdown Server Side Storybook page (a note under its Styling table) and the SCSS comments updated.

Consequences of this review:

-   The Storybook CSS API page and the AI docs are unchanged: one entry under `.phone`, default
    `var(--os-safe-area-top)`. The `.phone.android` private copy is declared after the generic one for that
    reason; the Android expression is still not listed.
-   A value on `.osui-dropdown-serverside` (the pattern root) reaches only the balloon that stays in the
    pattern. The moved `--at-content` balloon is portaled into `.content`, outside the pattern root, so it
    needs a value on `:root`, `.content` or the balloon itself.
-   A unitless `0`, or any other value that is not a length, is now reachable from `:root` or any ancestor,
    not only from a selector on the balloon. It makes every margin and cap that reads the inset invalid at
    computed-value time: the margin becomes `0px` and the cap `none`. The iOS landscape-with-search container
    keeps its `50vh` cap, which does not read the inset. It is documented, not guarded.
    -   Registering the public variable with `@property` would not work: a registered property always has a
        value, so the `var()` fallback would never apply and the platform default would be lost.
    -   Registering only the private copy would work, and was considered:
        `@property --_osui-dropdown-ss-balloon-safe-area-top { syntax: '<length>'; inherits: true; initial-value: 0px; }`.
        The public variable stays unregistered, so its fallback still applies. Measured in Chromium: unset
        keeps the platform default (101.6px), `0` and `auto` give `0px` (42.6px) instead of removing the caps,
        `20px` gives 62.6px.
    -   Not taken in this PR: it would be the first `@property` rule in the repository, it needs Safari 16.4+
        (older WebViews ignore it and behave as now), and how Service Studio handles `@property` in the
        classic bundles is unverified. It is the fix to reach for if a unitless `0` causes problems.
-   No specificity requirement on Android: the `.phone.android` rule only changes the private copy's fallback.
-   `--_osui-dropdown-ss-balloon-safe-area-top` is the first private `--_` variable in `src/scss`; the rules
    record the pattern and its form.

Browser emulation (fifth review), on the classic O11 bundle and on the compiled `dist/O11.OutSystemsUI.css`
(same results), 393×852, 59px top inset, container `margin-top`:

-   Default: 101.6px on iOS and Android, the same as before the review.
-   `0px` on `:root`: 42.6px on both platforms, for the page and the moved balloon. Before: ignored.
-   `0px` on `.phone .osui-dropdown-serverside__balloon`: 42.6px on both. Before: ignored on Android.
-   `0px` on `.osui-dropdown-serverside`: 42.6px for the page balloon; the moved balloon keeps 101.6px.
-   `0px` on `.content`: 42.6px.
-   Unitless `0`, wherever it is inherited: `margin-top` 0px and `max-height` none (portrait; the iOS
    landscape-with-search `50vh` cap does not read the inset).

### Checked and not changed

-   Review claim: the `--at-content` caps (portrait `85vh - header`, Android landscape and no-search landscape
    `90vh - inset`) are taller than the balloon's `max-height: 60vh`, so the end of the list would be cut off.
    Measured on a test page built from `dist/`, this does not happen. The opened balloon's `min-height: 100vh`
    overrides the `60vh` `max-height` (CSS gives `min-height` precedence), so the balloon fills the screen. The
    footer stayed on screen on iOS and Android, in portrait and landscape, with and without search.

### Tried and reverted, or kept as is

-   Renaming the variable to `--osui-dropdown-ss-balloon-safe-area-block-start` (§15: names carry the axis):
    kept as `-top`. The value is a physical `env()` inset, and §15 keeps safe-area declarations physical.
    This is a deliberate exception to the naming rule.
-   Leading `margin-top: 5vh` and inset-free `max-height` declarations as fallbacks for browsers without
    `env()`: tried during review and not kept. Every browser OutSystems UI supports has `env()`.
-   Excluding `--at-content` from the landscape caps with `:not(.osui-dropdown-serverside--at-content)`:
    reverted. The 60vh clipping it guarded against does not happen (see above).
-   Keeping the `--at-content` balloon under the header and moving the page balloon there too (header +
    header-content + 5vw everywhere): not chosen. It changes every plain-page dropdown in every app and keeps
    the dependency on a measured `--header-size-content`.
-   Teaching `scripts/generate-css-api-reference.mjs` to resolve nested selector chains, so the manifest would
    list `.phone.android .osui-dropdown-serverside__balloon` separately: tried during review and rolled back.
    The only generator change kept is the fifth review's, which reads private copies.

Positive consequences:

-   The search input and list start below the Dynamic Island, notch or status bar on every phone, and at the
    same place in every container: page, Popup, Tabs, Bottom Sheet, Notification and Sidebar.
-   One public knob, `--osui-dropdown-ss-balloon-safe-area-top`, lets an app change the inset, for example to
    `0px` in a web app that draws no system bars. Since the fifth review it can be set on `:root` or any
    ancestor of the balloon, on iOS and Android alike.
-   iOS focused search in landscape now stays on screen, a pre-existing problem found in review.
-   CSS only: no runtime cost and no TypeScript change.

Negative consequences:

-   The classic bundles hold the compiled `android-safe-area-top()` expression. If the function changes, the
    classic port must change too (the SCSS calls the function since the fifth review).
-   The Storybook CSS API page documents only the generic default, `var(--os-safe-area-top)`: the generator
    keeps the first declaration per outermost selector (`.phone`), so the Android override is not listed.
    Until the fourth review the Android rule came first and the page showed the Android expression instead.
-   The public variable is read through a private `--_osui-*` copy instead of being declared on the component
    root: an exception to §3 and a pattern used nowhere else. The CSS API and AI docs generators only
    recognise the exact form `--_osui-x: var(--osui-x, <default>)` (line breaks allowed); a private copy
    written differently silently drops out of the generated docs.
-   The new no-search `-servicestudio-margin-top: initial` may repeat the base container's declaration for the
    same element. It is harmless, but a Service Studio check could show it is unnecessary.
-   The variable name breaks the §15 naming rule, as accepted above. Both this and the private copy are
    recorded as exceptions in `.claude/rules/scss.md`.
-   A unitless `0` makes every margin and cap that reads the inset invalid (margin `0px`, no cap), and since
    the fifth review it can come from `:root` or any ancestor; registering the private copy with `@property`
    would guard it (see the fifth review). A value set on `.osui-dropdown-serverside` reaches only the
    balloon that stays in the pattern, not the one moved into `.content`. Both are documented at the
    declaration, in the rules and in this ADR.
-   The phone caps are still a set of overrides that depend on specificity and source order. A new cap must
    also subtract the inset.
-   Inside a Bottom Sheet, Notification or Sidebar the balloon no longer clears the header on screens where
    `--header-size-content` was measured above 0; it overlaps it like the page balloon does.
-   The landscape cap with search differs per platform: `50vh` on iOS, `90vh - inset` on Android. Pre-existing
    and left as is.

### Test cases

Device and Service Studio checks, which still need to be run:

-   iPhone with Dynamic Island, native build, Dropdown Server Side with search: the search input starts below
    the island and the list keeps its bottom margin.
-   Same device, Dropdown Server Side without search: same result.
-   Android, MABS 12+ edge-to-edge and an older MABS that reports `--status-bar-height`: the balloon starts
    below the status bar.
-   Dropdown Server Side inside a Bottom Sheet, Notification, Sidebar, Popup and Tabs on a phone, portrait and
    landscape: the balloon top is at the same place as on a plain page. In landscape with search the list is
    capped at 50vh on iOS and `90vh - inset` on Android; without search at `90vh - inset` on both.
-   iPhone with Dynamic Island, Dropdown Server Side with search inside a Bottom Sheet, search focused,
    portrait: the list ends where it ends on a plain page (`100vw - header` from the top); the island inset is
    added to the top margin and taken off the cap, so the bottom edge does not move.
-   iPhone in landscape, Dropdown Server Side with search, search focused, on the screen and inside a Bottom
    Sheet: the list is capped at half the screen height and stays on screen.
-   Android phone in landscape, Dropdown Server Side with and without search: the balloon fits the screen
    below the status bar.
-   Service Studio phone preview: Dropdown Server Side with and without search both preview with no top margin.

Browser emulation, done on a test page with the built CSS:

-   With a 59px top inset on an 852px-tall screen, the container top moved from 42.6px to 101.6px on both the
    `.ios` and `.android` classes, and the bottom edge stayed at 710.8px. With only a 24px Android status bar,
    the top was 66.6px.
-   iOS focused search at 390×844 portrait: the normal cap is unchanged at 291.8px.
-   After the unification, on a 393×852 viewport with a 59px inset, the container top is 101.6px for the page
    balloon and the moved balloon alike, on iOS and Android, portrait and landscape, with a long and a short
    list; the bottoms match too (710.8px portrait, 527.6px iOS landscape, 809.4px Android landscape).
-   iOS focused search at 844×390 landscape: both are capped at 195px (50vh), down from about 746px.
-   Inside a Bottom Sheet, Notification or Sidebar, iOS and Android, portrait and landscape, with and without
    search: the opened balloon is the full screen height and the footer stays on screen.

Automated checks: no new styling tests (the fifth review adds generator tests only, see above). The PR
pipeline derives the DropdownServerSide E2E tags from the changed path (`src/scss/04-patterns`) and runs the existing suite, which passed on O11 and ODC in all four browsers.
After the dev merge, all 28 PR checks pass, including "Check generated files are fresh". Chromatic reports
visual changes that still need review. Nothing in the suite opens the dropdown inside a Bottom Sheet,
Notification or Sidebar on a phone, so the unified offset is covered only by the browser emulation above.

### Release notes

As published on ROU-13249 for OutSystems UI 3.1.1 (O11 and ODC):

> Fixed an issue that caused the Dropdown Server Side balloon to be cut off by the Dynamic Island on native
> mobile apps.
> This occurred on phones whose top safe area is taller than the balloon's top margin, such as iPhones with a
> Dynamic Island. The balloon now starts below the device's top inset on iOS and Android, at the same position
> on a screen and inside a Popup, Tabs, Bottom Sheet, Notification or Sidebar; inside the last three it no
> longer sits below the application header. The inset can be adjusted with the CSS variable
> `--osui-dropdown-ss-balloon-safe-area-top`, set with a selector on `.osui-dropdown-serverside__balloon` and
> a length value.

The last sentence predates the fifth review and must change on the ticket. Proposed replacement: "The inset
can be adjusted with the CSS variable `--osui-dropdown-ss-balloon-safe-area-top`, set to a length value (for
example `0px`) on `:root` or on an element that contains the balloon."

## Links

-   ROU-13249 (this decision) and PR #1375.
-   ROU-3469 (origin of the 5vh margin), ROU-11549 (balloon moved to `.content` inside Bottom Sheet,
    Notification and Sidebar).
-   ROU-13244 and ADR-0001's 2026-11-27 amendment (`100vh`/`100dvh` viewport pair on the no-search cap).
-   `.claude/rules/scss.md` §3 (component CSS API), §12 (safe-area indirection), §15 (logical box model).
-   `scripts/lib/css-api-knob.mjs` (how the generators read a private copy).
-   `classic-theme/README.md`, "Hand-applied ports", 2026-11-30 entry.

## Date

2026-11-30
