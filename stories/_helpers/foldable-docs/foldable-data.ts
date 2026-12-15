/**
 * Content data for the "Foldable devices" docs page. Prose lives in
 * FoldableDocPage.tsx; everything tabular or listed lives here so the page stays
 * readable. The inset numbers are shared with the stories through
 * `_helpers/duo.ts` (single source); the pattern table below was derived from a
 * grep of `--os-safe-area-*` across `src/scss` on 2026-12-15 — re-run it when a
 * pattern's safe-area rules change:
 *
 *   rg -n "os-safe-area" src/scss --glob '!**\/tokens/**'
 */

/** Platform classes per pose — what `SetDeviceClass` + the breakpoints produce. */
export interface PoseClassRow {
	pose: string;
	window: string;
	classes: string;
	note: string;
}

export const POSE_CLASS_ROWS: PoseClassRow[] = [
	{
		pose: 'Outer · portrait',
		window: '466 × 678',
		classes: 'ios phone portrait',
		note: 'Below the 700px phone breakpoint.',
	},
	{
		pose: 'Outer · landscape',
		window: '678 × 466',
		classes: 'ios phone landscape',
		note: 'Still a phone: 678px is below the breakpoint.',
	},
	{
		pose: 'Inner · portrait',
		window: '669 × 951',
		classes: 'ios phone portrait',
		note: '669px wide — the big inner display still classes as a phone when upright.',
	},
	{
		pose: 'Inner · landscape',
		window: '951 × 669',
		classes: 'ios tablet landscape',
		note: 'Between 700 and 1024px — tablet rules (menu behaviours, type scale) apply.',
	},
	{
		pose: 'Split View pane',
		window: '469 × 669',
		classes: 'ios phone portrait',
		note: 'Each window measures itself: a pane is a narrow phone, whatever the display.',
	},
];

/** One row of the "which patterns read the insets" table. */
export interface PatternGateRow {
	pattern: string;
	file: string;
	edges: string;
	gate: string;
	duoReady: boolean;
}

/**
 * Every shipped rule set that reads `--os-safe-area-*`, with its gate. "Duo ready"
 * means the side inset is honoured in every orientation, so the pattern clears the
 * outer display's portrait camera column without app CSS. A `.landscape`-gated side
 * inset predates ADR-0027 and does NOT fire on the Duo's portrait column.
 */
export const PATTERN_GATE_ROWS: PatternGateRow[] = [
	{
		pattern: 'Native layout — header, content, bottom bar',
		file: '02-layout/_header-layout-native.scss · _page-gutters.scss',
		edges: 'left + right',
		gate: 'Always (every orientation and platform — ADR-0027)',
		duoReady: true,
	},
	{
		pattern: 'Native layout — header top / footer height',
		file: '02-layout/_layout.scss · _header-layout-native.scss',
		edges: 'top · bottom',
		gate: 'iOS (`.ios`)',
		duoReady: true,
	},
	{
		pattern: 'Blank layout content',
		file: '02-layout/_page-gutters.scss',
		edges: 'left + right',
		gate: 'Always (content knobs; opt out per screen)',
		duoReady: true,
	},
	{
		pattern: 'Login screen',
		file: '02-layout/_login.scss',
		edges: 'all four',
		gate: 'Always (pads its own background element)',
		duoReady: true,
	},
	{
		pattern: 'Bottom Bar items',
		file: '04-patterns/04-navigation/_bottom-bar-item.scss',
		edges: 'bottom',
		gate: 'Always',
		duoReady: true,
	},
	{
		pattern: 'Action Sheet',
		file: '04-patterns/03-interaction/_action-sheet.scss',
		edges: 'bottom + left + right',
		gate: 'Always',
		duoReady: true,
	},
	{
		pattern: 'Notification',
		file: '04-patterns/03-interaction/notification/_notification.scss',
		edges: 'anchored edges',
		gate: 'Always',
		duoReady: true,
	},
	{
		pattern: 'Lightbox Image (overlay chrome)',
		file: '04-patterns/03-interaction/_lightbox-image.scss',
		edges: 'left + right · top (iOS)',
		gate: 'Always',
		duoReady: true,
	},
	{
		pattern: 'Floating Content',
		file: '04-patterns/02-content/_floating-content.scss',
		edges: 'anchored edges',
		gate: 'Phone / tablet device classes',
		duoReady: true,
	},
	{
		pattern: 'Master Detail (detail pane)',
		file: '04-patterns/01-adaptive/_master-detail.scss',
		edges: 'all four',
		gate: 'Phone (`.phone`)',
		duoReady: true,
	},
	{
		pattern: 'Dropdown Server Side (phone balloon)',
		file: '04-patterns/03-interaction/dropdown/_dropdown-serverside.scss',
		edges: 'top',
		gate: 'Phone balloon (ADR-0024)',
		duoReady: true,
	},
	{
		pattern: 'Section Index (sticky rail)',
		file: '04-patterns/04-navigation/section-index/_sectionindex.scss',
		edges: 'right',
		gate: 'Phone (`.phone`), RTL mirrored by hand',
		duoReady: true,
	},
	{
		pattern: 'Bottom Sheet',
		file: '04-patterns/01-adaptive/bottom-sheet/_bottomsheet.scss',
		edges: 'bottom always · sides `.landscape` only',
		gate: 'Side insets gated on `.landscape`',
		duoReady: false,
	},
	{
		pattern: 'Floating Actions',
		file: '04-patterns/03-interaction/_floating-actions.scss',
		edges: 'bottom `.portrait` · right `.landscape`',
		gate: 'Side inset gated on `.phone.ios.landscape`',
		duoReady: false,
	},
	{
		pattern: 'Sidebar',
		file: '04-patterns/04-navigation/sidebar/_sidebar.scss',
		edges: 'top + bottom always · left strip `.landscape`',
		gate: 'Side strip gated on `.phone.landscape`',
		duoReady: false,
	},
	{
		pattern: 'Menu / side menu',
		file: '02-layout/_menu.scss · _menu-app-menu-links.scss',
		edges: 'left + bottom + top',
		gate: 'Parts gated on `.landscape` / `.portrait`',
		duoReady: false,
	},
];

/** Do / don't lists. */
export const DO_ITEMS: string[] = [
	'Read the insets — var(--os-safe-area-top/right/bottom/left) — and compose them with your own spacing via calc() or max().',
	'Treat each edge independently: on the Duo the insets are asymmetric, and which side holds the 84px flips on rotation.',
	'Keep backgrounds full-bleed and move the content in with padding on the element that paints the background.',
	'Let layouts resize: the same app renders at 382–951 CSS px wide across poses and Split View.',
	'Test with the Xcode 27.1 simulator (Device Hub) — insets differ between SDK versions.',
];

export const DONT_ITEMS: string[] = [
	'Don\u2019t hardcode 84px, 82px or any inset: the numbers are measured, unpublished, and can change per hardware generation and SDK.',
	'Don\u2019t detect the device (user-agent or screen size): it misses Split View windows, and WebKit advises against it. The insets already carry the truth.',
	'Don\u2019t mirror inset padding with logical properties — env() values are physical and never flip in RTL.',
	'Don\u2019t pad `.header` or `.bottom-bar-wrapper` sides directly: the library owns those paddings in every orientation. Use `.header-top` / `.bottom-bar`.',
	'Don\u2019t assume portrait means "no side inset" — the Duo\u2019s outer display breaks that rule.',
];

/** When every inset reads 0. */
export const ZERO_INSET_ITEMS: string[] = [
	'The app shell was built with the iOS 26 SDK or earlier: the app does not extend under the status bar and camera, so there is nothing to inset.',
	'The page does not declare viewport-fit=cover (OutSystems UI sets it; a custom shell may not).',
	'Safari on the Duo\u2019s closed display: WebKit keeps the page out of the 84px column entirely and paints only the page background there, so the insets read 0 — put your real background on html/body.',
	'Desktop browsers and devtools device emulation: env(safe-area-inset-*) is 0 — which is why these stories inject the values via --os-safe-area-*.',
];

/** Sources, split by trust level. */
export interface SourceLink {
	label: string;
	url: string;
	note: string;
}

export const OFFICIAL_SOURCES: SourceLink[] = [
	{
		label: 'Apple HIG — Designing for iPhone Duo',
		url: 'https://developer.apple.com/design/human-interface-guidelines/designing-for-iphone-duo',
		note: 'Poses, vertical controls, reserved regions, asymmetric safe areas.',
	},
	{
		label: 'Apple — Preparing your app for iPhone Duo',
		url: 'https://developer.apple.com/documentation/technologyoverviews/preparing-your-app-for-iphone-duo',
		note: 'SDK tiers (26 / 27 / 27.1), reserved-region APIs, bar behaviour.',
	},
	{
		label: 'WebKit — Features for Safari 27.1',
		url: 'https://webkit.org/blog/18486/webkit-features-for-safari-27-1/',
		note: 'Viewport sizes per pose; Safari does not extend content behind the side controls; Device Posture + Viewport Segments previews.',
	},
];

export const MEASURED_SOURCES: SourceLink[] = [
	{
		label: 'safearea.info — iPhone Duo',
		url: 'https://safearea.info/iphone-duo',
		note: 'Window sizes, insets and reserved regions per pose and SDK, measured in the simulator.',
	},
	{
		label: 'iPhone Duo Best Practices — Safe areas and viewport-fit',
		url: 'https://iphoneduobestpractices.com/web/safe-areas',
		note: 'env() values measured per context (Safari vs full-window web view).',
	},
	{
		label: 'Capacitor Foldable — iPhone Duo support',
		url: 'https://erkamyaman.github.io/capacitor-foldable/iphone-duo.html',
		note: 'Hybrid-shell behaviour: bar placement, the 84px side inset arriving as env(safe-area-inset-right), simulator tips.',
	},
];

/** The JavaScript probe recipe (reading resolved inset pixels from a probe element). */
export const JS_PROBE_CODE = `// Read the resolved insets in px. getPropertyValue('--os-safe-area-top') returns
// the unresolved max() expression, so resolve it through a probe element instead.
function readSafeArea() {
	const probe = document.createElement('div');
	probe.style.cssText =
		'position: fixed; visibility: hidden; pointer-events: none;' +
		'padding: var(--os-safe-area-top) var(--os-safe-area-right)' +
		' var(--os-safe-area-bottom) var(--os-safe-area-left);';
	document.body.appendChild(probe);
	const s = getComputedStyle(probe);
	const result = {
		top: parseFloat(s.paddingTop),
		right: parseFloat(s.paddingRight),
		bottom: parseFloat(s.paddingBottom),
		left: parseFloat(s.paddingLeft),
	};
	probe.remove();
	return result;
}`;

/** The fold-aware progressive-enhancement recipe (Device Posture + Viewport Segments). */
export const FOLD_AWARE_CODE = `/* Progressive enhancement only: Chrome/Edge 138+; Safari 27.1 has both
   behind feature flags on iPhone Duo. Layouts must work without it. */
@media (device-posture: folded) and (horizontal-viewport-segments: 2) {
	.two-pane {
		display: grid;
		grid-template-columns:
			env(viewport-segment-width 0 0)
			1fr
			env(viewport-segment-width 1 0);
	}
}`;
