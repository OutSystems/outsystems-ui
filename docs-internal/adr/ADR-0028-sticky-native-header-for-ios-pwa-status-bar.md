# ADR-0028: Keep the native layout header sticky so iOS PWAs color the status bar from it

## Status

Proposed

## Context

Since v3.0.0 (#1300, ROU-11511), `src/scss/02-layout/_native-scroll.scss` makes the native-layout
header a `position: relative` grid row on every platform. The rule came from the removed
`_ios-bounce.scss`, where it only applied under `.ios .layout-native.ios-bounce`. Dropping both the
`.ios` scope and the class made it apply everywhere.

iOS 26+ colors the status bar of an installed PWA from a sticky or fixed element at the top of the
page, otherwise from the body background, and no longer reads `theme-color`. With no sticky header,
the status bar starts white and only takes the header color after the first screen change
(ROU-13310). The Classic theme keeps the header `position: sticky; top: 0` outside `ios-bounce`, so
it is not affected.

## Decision Drivers

- The status bar matches the header color from launch, as with the Classic theme.
- No change to the layout or to the stacking order of the header and its overlays.
- No JavaScript and no platform change.
- Same behavior on O11 and ODC.

## Considered Options

- Option 1: a sticky header inside the native-scroll grid (`position: sticky; top: 0`, keeping
  `grid-area: header`)
    - Pros: one declaration. No layout change: `.main` does not scroll, and a sticky grid item
      cannot leave its own `auto` row. Same stacking context: `.header` already has
      `z-index: var(--layer-global-navigation)`, so it was its own stacking context as `relative`.
    - Cons: on iOS, a sticky header inside this grid never shipped for apps that used
      `ios-bounce`, so rubber-band scrolling, the keyboard and screen transitions need device checks.
- Option 2: a body background that matches the header
    - Pros: works on any iOS version that samples the body.
    - Cons: the header color is per app and per screen, and the color would also tint the content
      and the overscroll areas.
- Option 3: `theme-color` or `apple-mobile-web-app-status-bar-style`
    - Pros: the documented web mechanism.
    - Cons: iOS 26+ ignores `theme-color`, and the platform serves these meta tags, not OutSystems
      UI.
- Option 4: JavaScript that copies the header color onto `theme-color` or the body
    - Pros: follows runtime color changes.
    - Cons: runtime cost and timing problems at launch, for something CSS already does.

## Decision Outcome

Chosen option: "Option 1", because it is the only one that colors the status bar from launch
without changing the layout, the stacking order, the content background or the platform.

Positive consequences:

- The installed PWA's status bar has the header color from launch, matching the Classic theme.
- No port to the Classic theme snapshots is needed.

Negative consequences:

- It relies on iOS behavior that Apple does not document (developer reports and on-device
  checks), which a future iOS version could change.
- iOS needs device regression checks: rubber-band scrolling, the keyboard, screen transitions, and
  a header colored on an inner container instead of `.header`.

## Links

- ROU-13310 (this fix), ROU-11511 and #1300 (origin of the `relative` rule), #1397 (the fix PR).
- ADR-0001 (viewport height and the `ios-bounce` layout background).

## Date

2026-12-16
