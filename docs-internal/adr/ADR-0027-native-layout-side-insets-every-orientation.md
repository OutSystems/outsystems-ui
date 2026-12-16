# ADR-0027: Native layout pads the side safe-area insets in every orientation

## Status

Accepted

## Context

The native layout applied the side safe-area insets to its three bands — header, content and
bottom bar — only under the `.landscape` body class (`02-layout/_header-layout-native.scss`).
That gate was sound while every iPhone reported side insets exclusively in landscape. The
iPhone Duo broke the assumption: its closed (outer) display reserves a side column for the
front camera and the system's vertical controls, and reports it as a side `env(safe-area-inset-*)`
**in portrait too** (about 84 CSS px in the Xcode 27.1 simulator; Apple publishes no numbers).
The column flips sides when the device rotates. In an OutSystems native app on the Duo, header
actions, content and bottom-bar items therefore rendered under the camera column in portrait.

A second, independent cause sat in the page-gutter API (`02-layout/_page-gutters.scss`). The
content side knobs default to `calc(var(--os-safe-area-*) + var(--osui-layout-gutter))` on
`.layout`, but the `.layout.layout-native` override — a 1:1 port of the old ThemeGrid rule
`.layout-native .main-content.ThemeGrid_Container { padding: 0 }` (ROU-13043) — redefined the
derived knobs themselves to `0`. The intent was "no page gutter on native", but zeroing the
derived values also discarded the inset they add. Only the `.landscape` rule put it back, and
only in landscape, and only for non-blank layouts.

Constraints:

-   The visual requirement is "backgrounds full-bleed, content inset": the colors of the header,
    the page ground and the bottom bar must keep reaching the physical screen edges, with only
    the elements inside moving in. Padding on the element that paints the background does
    exactly that; margins or wrappers do not.
-   Devices rotate, fold, unfold and enter Split View; the padded side changes at runtime.
-   The Duo cannot be reliably detected. WebKit advises against user-agent sniffing, measured
    reports disagree on what the unfolded Duo's UA says (iPhone vs Mac), and a screen-size match
    misses Split View windows (469 pt wide, same 84 px inset).
-   The theme invariant: apps customize through CSS variables, not component rules.
-   `.claude/rules/scss.md` §15: every declaration reading `--os-safe-area-*` stays physical.
-   The classic-theme snapshots must receive the same behavior by hand, without tokens.

## Decision Drivers

-   Content must clear the camera / side-controls column on the Duo in every pose, and follow
    the column when the device rotates or folds, with no reload and no JavaScript.
-   Backgrounds must keep painting edge to edge.
-   Phones and tablets that report no side inset in portrait must render pixel-identical.
-   Apps must keep a clean override surface (per-layout and per-screen).

## Considered Options

-   Option 1: detect the iPhone Duo by physical screen size and scope the CSS to new
    `iphone-duo` / `iphone-duo-outer` body classes (the `iphonex` precedent)
    -   Pros: surgical; a hook for future Duo-specific styling.
    -   Cons: new TypeScript, enum, resize listener and cache invalidation; misses Split View
        windows; a size table needs maintenance per hardware generation; Apple advises against
        display-specific dependencies. All of it duplicates information `env()` already carries.
-   Option 2: extend the rule to iOS in every orientation (`.landscape ..., .ios ...`)
    -   Pros: small diff; Android untouched.
    -   Cons: depends on the UA-derived `ios` body class, whose value on the Duo is disputed;
        if the class is missing the fix silently never applies. The insets need no platform.
-   Option 3: inset-driven CSS with no platform or orientation condition (chosen)
    -   Pros: works wherever the system reports an inset, including rotation, fold and Split
        View; a no-op (inset 0) everywhere else; no new API, no JavaScript, no detection.
    -   Cons: Android portrait headers now also honor a side `env()` inset (behavior change,
        normally 0 today); apps that padded `.header` / `.bottom-bar-wrapper` directly are
        overridden in portrait too (they already were in landscape).
-   Option 4 (content wiring): compose `calc(inset + knob)` in a separate `.main-content` rule
    -   Pros: no change to the knob defaults.
    -   Cons: the knob means "total side padding, inset included" on web but would mean "extra
        padding on top of the inset" on native; an app copying the web pattern
        (`calc(inset + 16px)`) would double the inset; no clean per-screen opt-out.
-   Option 5 (content wiring): redefine the content knobs on native as `var(--os-safe-area-*)`
    -   Pros: works.
    -   Cons: repeats the inset expression the base knobs already carry; the knob redefinition
        was the bug in the first place.
-   Option 6 (content wiring): zero only `--osui-layout-gutter` on native (chosen)
    -   Pros: the base knobs (`calc(inset + gutter)`) resolve to the inset by themselves; the
        native override goes back to expressing its real intent ("no gutter"); one meaning for
        the knob in every layout; smallest surface.
    -   Cons: native rejoins the gutter cascade — see consequences.

## Decision Outcome

Chosen options: "Option 3" with "Option 6", because together they satisfy every driver with the
smallest API and no runtime: the system's own inset is the single source of truth, and the
existing knobs deliver it to the content.

### The change

`src/scss/02-layout/_page-gutters.scss`:

-   `.layout.layout-native` now sets `--osui-layout-gutter: 0` and the three footer knobs to 0,
    and no longer redefines the four content knobs. With the gutter at 0, the content block
    knobs resolve to 0 and the content side knobs resolve to the safe-area inset. The footer
    knobs stay 0 because the native footer is the bottom bar: the inset belongs on
    `.bottom-bar-wrapper`, which paints the background, not on `.footer`.
-   New `.layout.layout-native:has(.login-screen)` resets the content side knobs to 0: the
    login screen already pads all four insets on its own background-painting element
    (`_login.scss`), so the layout must not pad a second time.

`src/scss/02-layout/_header-layout-native.scss`:

-   The `.landscape` block became `.layout.layout-native:not(.blank) { .header, .bottom-bar-wrapper { padding-left/right: var(--os-safe-area-*) } }`.
    Same declarations, same (0,4,0) specificity (so it still out-ranks the (0,3,0)
    `.android .layout-native .header` rule), no orientation gate. `:not(.blank)` keeps the
    specificity the rule always had; blank layouts have neither band, and their content is
    covered by the knobs.
-   Physical `left`/`right` on purpose: the value is a physical `env()` that never mirrors (§15).

Blank layouts are deliberately **included** for the content: a custom splash or onboarding
screen can sit under the camera like any other screen. A full-bleed design opts out by setting
`--osui-layout-content-padding-left/right: 0px` on its layout (ExtendedClass), at (0,2,0),
later in the cascade — no `!important`.

### Classic theme

Ported by hand to both `classic-theme/` bundles (same procedure as ADR-0024): the `.landscape`
rule was replaced in place by the same selector list, and a new
`.layout.layout-native:not(:has(.login-screen)) .main-content` rule with the same two
declarations was added immediately after `.layout-native .main-content.ThemeGrid_Container { padding: var(--space-none) }`,
which it out-ranks at (0,4,0). No mapping needed: `--os-safe-area-*` is spelled the same in
both themes and no token values are involved. The snapshot has no page-gutter knobs, so the
per-screen opt-out there is an ordinary CSS override. Logged under "Hand-applied ports" in
`classic-theme/README.md` (2026-12-15).

Positive consequences:

-   On the Duo's outer display the header actions, content and bottom-bar items clear the
    camera column in portrait and both landscapes, follow it across rotation, fold, unfold and
    Split View, and the header, page ground and bottom bar colors keep painting edge to edge.
-   Works on any future device that reports a side inset in any pose, with no code change.
-   The content knob keeps one meaning in every layout: total side padding, inset included.
-   No TypeScript, no detection, no new public API; the CSS API manifest shrinks by three
    native entries and gains the gutter and the carve-out.

Negative consequences:

-   Android portrait: the header now reads `max(env(safe-area-inset-*), var(--safe-area-inset-*))`
    on the sides where the (0,3,0) Android rule used the shell variable alone, and the content
    and bottom bar pad any reported side inset (normally 0 today). Verified identical in the
    harness when side insets are 0.
-   Native rejoins the gutter cascade: an app gutter override at (0,2,0) or stronger that loads
    after the library (for example `.phone .layout { --osui-layout-gutter: 24px }`) now also
    pads native content (inset + 24px), where native used to ignore it. The documented
    one-liner `.layout { --osui-layout-gutter: ... }` at (0,1,0) still does not reach native.
    Restore with `--osui-layout-gutter: 0` on `.layout.layout-native`.
-   The native gutter reset ties with the `.tablet .layout` / `.phone .layout` breakpoint block
    at (0,2,0) and wins by source order; the comment on the rule pins it after that block.
-   An app's own side padding on `.header` or `.bottom-bar-wrapper` is overridden in every
    orientation (it already was in landscape); custom padding belongs on `.header-top` or
    `.bottom-bar`.
-   An app override of the content side knobs on native sets the total, so it must include the
    inset (`calc(var(--os-safe-area-left) + 16px)`, with a unit — a unitless `0` invalidates
    nothing here, but `0` without a unit breaks a `calc()` chain if the app composes one).
-   On engines without `:has()` (Safari < 15.4, Chrome < 105) the login carve-out is dropped
    and a native login screen pads the inset twice — cosmetic; the repo already depends on
    `:has()` elsewhere.
-   Hand-applied classic ports are wiped by a snapshot refresh; the README entry is the replay
    record.

### Verification

No automated coverage exists for these paths (`02-layout/` triggers no E2E tags; Chromatic
photographs the new theme only; nothing covers `classic-theme/`). Verified with a headless-
Chrome harness over the built bundles (new O11/ODC and both classic bundles, before and after),
using the simulator-measured poses: closed portrait (right 84), closed landscape left/right
(84 flipping sides), inner portrait (top 82, sides 0), inner landscape (right 84), Split View
(469 pt, right 84). Asserted: computed paddings equal the inset on all three bands; painted
boxes stay viewport-wide; header actions end before the inset edge; a runtime class/inset flip
swaps the padded side without reload; regular-iPhone portrait and landscape, Android with no
side inset, web layouts and the login screen render identical to the baseline; the per-screen
opt-out and the knob/gutter overrides behave as documented. The Duo poses ran **without** the
`ios` body class, proving the fix needs no platform class.

Still to run on hardware or the Xcode 27.1 simulator: read `--os-safe-area-*` per pose, rotate
through all poses, fold/unfold with the app open, Split View, a login screen and one custom
blank screen — on the new theme and with the Storybook Theme toggle on Classic (ODC bundle;
the O11 classic edit is validated by diff and harness only).

### Release notes

> Native apps now respect the device's side safe-area insets in every orientation, not only in
> landscape. On iPhone Duo, the header, content and bottom bar clear the camera and
> side-controls column of the outer display in portrait, follow it when the device rotates or
> folds, and their backgrounds keep filling the whole screen. Blank layouts apply the same
> insets to their content; a full-bleed screen can opt out by setting
> `--osui-layout-content-padding-left/right: 0px` on its layout.

## Links

-   ROU-13043 (ThemeGrid → `--osui-layout-*` migration, origin of the zeroed knobs).
-   ADR-0024 (Dropdown Server Side top safe area — the same inset sources and classic-port procedure).
-   `.claude/rules/scss.md` §12 (safe-area indirection), §15 (physical sides for safe-area reads).
-   `classic-theme/README.md`, "Hand-applied ports", 2026-12-15 entry.
-   Apple, "Designing for iPhone Duo" (HIG) and "Preparing your app for iPhone Duo"; WebKit,
    "WebKit Features for Safari 27.1" (viewport table, UA guidance). Inset values measured by
    third parties in the Xcode 27.1 simulator; Apple publishes none.

## Date

2026-12-15
