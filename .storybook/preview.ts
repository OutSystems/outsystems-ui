import type { Preview, Decorator } from '@storybook/html-vite';
import { addons } from 'storybook/preview-api';
import { GLOBALS_UPDATED, STORY_CHANGED } from 'storybook/internal/core-events';
// Storybook docs-page chrome (Inter font, sidebar/sbdocs styling) — ported from
// the design-tokens Storybook. Only styles the docs/MDX surfaces, not the patterns.
import './docs.scss';
import './docs-pages.scss';
import './welcome.scss';
import './getting-started.scss';
import './component-library.scss';
import './css-architecture.scss';
import './css-api-reference.scss';
import './migration.scss';
import './llms.scss';
import './theme-editor.scss';
import './foundations.scss';
import './pattern-docs.scss';
import './phone-frame.scss';
import './duo-frame.scss';
import './accordion-demos.scss';
import './blank-slate-demos.scss';
import './carousel-demos.scss';
import './flip-content-demos.scss';
import './floating-content-demos.scss';
import './card-demos.scss';
import './card-background-demos.scss';
import './demo-icons.scss';
import './docs-dark.scss';
import {
	CH_OVERRIDES_CHANGED,
	CH_RESET,
	CH_STATE_REQUEST,
	clearThemeOverrides,
	themeOverrideCount,
} from '../stories/_helpers/theme-roles';
import { initDocsAppearanceSync, applyAppAppearance } from '../stories/_helpers/docs-appearance';
import { resolveAppearance } from '../stories/_helpers/storybook-appearance.js';
import { waitForCanvasFonts } from '../stories/_helpers/fonts';
import { setUidScope } from '../stories/_helpers/osui';

/**
 * Icon-library root classes (see src/scss/01-foundations/_icon-library-odc.scss):
 *  • `.iconLibrary-phosphor` on :root overrides the `--osui-icon-*` vars + font to Phosphor.
 *  • `.icon-library-FontAwesome` / `.icon-library-Phosphor` gate the flatpickr month-nav arrows.
 * Phosphor is the default in this Storybook (the `iconLibrary` toolbar global defaults to
 * `Phosphor`, adding `.iconLibrary-phosphor`). FontAwesome stays the SCSS `:root` fallback
 * (no class needed) and remains selectable from the toolbar; in that mode we add
 * `.icon-library-FontAwesome` so the flatpickr arrows resolve too.
 */
const ICON_LIB_FONTAWESOME = 'icon-library-FontAwesome';
const ICON_LIB_PHOSPHOR_VARS = 'iconLibrary-phosphor';
const ICON_LIB_PHOSPHOR_FLATPICKR = 'icon-library-Phosphor';

/**
 * Theme toggle — swaps the `#osui-theme` <link> href between the new token-based
 * theme (the freshly compiled bundle in /osui) and the pre-migration CSS snapshot
 * (/classic-theme, the Phase 0 baseline). Lets reviewers eyeball the old vs new look
 * side by side without rebuilding. Both are full self-contained stylesheets, so
 * swapping the href is enough — no class toggling needed.
 */
const THEME_HREF = {
	new: '/osui/ODC.OutSystemsUI.css',
	classic: '/classic-theme/ODC.OutSystemsUI.css',
} as const;

/**
 * Ceiling on the stylesheet wait, mirroring the font gate's reasoning: a broken
 * or unreachable CSS request must not hang the whole canvas — better to capture
 * with whatever is in effect than to show nothing.
 */
const THEME_CSS_TIMEOUT_MS = 5000;

/**
 * Whether Chromatic photographs the dark mode in this build. Read at `build-storybook`
 * time: `.github/workflows/chromatic.yaml` sets `STORYBOOK_CHROMATIC_DARK=false` on a PR
 * build unless the PR carries the `chromatic-dark` label, and `true` on push builds, so
 * the `dev` baseline always has both modes. Anything but an explicit `false` (local
 * runs, `npm run chromatic`) keeps dark in, so the default fails safe (ADR-0025).
 */
const SNAPSHOT_DARK_MODE = import.meta.env.STORYBOOK_CHROMATIC_DARK !== 'false';

/**
 * Resolves once the theme `<link>` has a parsed stylesheet. Needed because
 * Chromatic captures as soon as loaders/decorators settle: a snapshot taken in a
 * non-default mode (classic) between the href swap and the CSS arriving would
 * photograph the wrong theme. `link.sheet` is non-null once the stylesheet is
 * applied; before that, wait for `load`/`error` with the timeout as backstop
 * (covers the listeners racing an already-fired event).
 */
function whenThemeStylesheetReady(link: HTMLLinkElement): Promise<void> {
	if (link.sheet !== null) {
		return Promise.resolve();
	}
	return new Promise<void>((resolve) => {
		const settle = () => resolve();
		link.addEventListener('load', settle, { once: true });
		link.addEventListener('error', settle, { once: true });
		setTimeout(settle, THEME_CSS_TIMEOUT_MS);
	});
}

function applyTheme(theme: string): Promise<void> {
	const link = document.getElementById('osui-theme') as HTMLLinkElement | null;
	if (link === null) {
		return Promise.resolve();
	}
	const href = THEME_HREF[theme as keyof typeof THEME_HREF] ?? THEME_HREF.new;
	// Only reassign when it actually changes to avoid a needless reflow / FOUC.
	if (!link.href.endsWith(href)) {
		link.setAttribute('href', href);
	}
	return whenThemeStylesheetReady(link);
}

function applyIconLibrary(library: string): void {
	const root = document.documentElement;
	if (library === 'Phosphor') {
		root.classList.add(ICON_LIB_PHOSPHOR_VARS, ICON_LIB_PHOSPHOR_FLATPICKR);
		root.classList.remove(ICON_LIB_FONTAWESOME);
	} else {
		root.classList.add(ICON_LIB_FONTAWESOME);
		root.classList.remove(ICON_LIB_PHOSPHOR_VARS, ICON_LIB_PHOSPHOR_FLATPICKR);
	}
}

/**
 * Right-to-left toggle — mirrors how the platform renders an RTL app. OUI's CSS
 * keys off the `is-rtl` class on `<body>` (OSFramework `Constants.IsRTLClass`),
 * while newer logical-property rules (`margin-inline-*`, `inset-inline`) respond
 * to the `dir` attribute — so we set both: the class on the body and `dir` on the
 * root element.
 */
const IS_RTL_CLASS = 'is-rtl';

function applyDirection(rtl: boolean): void {
	document.body.classList.toggle(IS_RTL_CLASS, rtl);
	document.documentElement.setAttribute('dir', rtl ? 'rtl' : 'ltr');
}

/**
 * Appearance toggle — exercises the dark theme
 * (src/scss/tokens/_theme-dark.scss, generated from the design tokens' dark mode;
 * it re-maps the --token-* set and self-applies under `.os-dark-theme`).
 *
 * The class goes on `<html>`, NOT `<body>`, and that is load-bearing rather than
 * stylistic. The framework theme-layer roles (`--color-*`) are declared at
 * `:root`, i.e. on `<html>`, as `var(--token-…, <light fallback>)`. A custom
 * property's `var()` is substituted using the computed values on the element the
 * declaration applies to — so overriding `--token-*` on `<body>` comes too late:
 * `--color-background-surface` has already resolved to its light fallback on
 * `<html>` and inherits down as that literal. Put the class on `<html>` and the
 * tokens are defined on the very element the roles resolve on, so every
 * `--color-*` knob flips to dark for free.
 *
 * `.os-dark-theme` is an element-agnostic class selector, so no CSS change was
 * needed for this — only the choice of element. Light is the default and has no
 * class at all (there are no light `--token-*` declarations anywhere; light is
 * the fallback baked into every `$token-*`).
 *
 * Requires a bundle built AFTER the dark theme was added (the dark CSS lives in
 * `/osui/ODC.OutSystemsUI.css`); rebuild with `npm run dev --target=odc`.
 */
const PATTERN_DARK_CLASS = 'os-dark-theme';

function applyColorScheme(scheme: string): void {
	document.documentElement.classList.toggle(PATTERN_DARK_CLASS, scheme === 'dark');
}

const PREVIEW_GLOBAL_DEFAULTS = {
	iconLibrary: 'Phosphor',
	theme: 'new',
	direction: 'ltr',
	colorScheme: 'light',
	accessibleFeatures: 'off',
} as const;

/** Toolbar globals shared by story decorators and MDX docs pages. */
function applyPreviewGlobals(globals: Record<string, unknown>): void {
	['desktop', 'active-screen'].forEach((c) => document.body.classList.add(c));
	document.body.classList.toggle('has-accessible-features', globals.accessibleFeatures === 'on');
	applyDirection(globals.direction === 'rtl');
	applyIconLibrary((globals.iconLibrary as string) ?? PREVIEW_GLOBAL_DEFAULTS.iconLibrary);
	applyTheme((globals.theme as string) ?? PREVIEW_GLOBAL_DEFAULTS.theme);
	applyColorScheme((globals.colorScheme as string) ?? PREVIEW_GLOBAL_DEFAULTS.colorScheme);
}

/**
 * Back to the top whenever the selection changes. Storybook resets the `<html>` offset
 * on every story / docs switch, but a docs page scrolls on `<body>` (`overflow: auto`
 * in preview-head.html; `<html>` is `overflow: hidden`), so a long page handed its
 * scroll position to the next one. `STORY_CHANGED` fires on the same condition as
 * Storybook's own reset (story id or view mode changed), before the next page renders;
 * anchor links still win, as the docs container scrolls to the hash afterwards.
 */
function resetPreviewScroll(): void {
	document.documentElement.scrollTop = 0;
	document.body.scrollTop = 0;
}

/**
 * MDX docs pages skip preview story decorators — sync toolbar globals (icon font,
 * theme href, RTL, pattern dark mode, a11y body class) via the preview channel, and
 * reset the scroll position when the selection changes.
 */
let previewToolbarSyncReady = false;

function wirePreviewToolbarSync(): boolean {
	let channel;
	try {
		channel = addons.getChannel();
	} catch {
		return false;
	}
	if (!channel) return false;

	channel.on(GLOBALS_UPDATED, ({ globals }: { globals?: Record<string, unknown> }) => {
		if (globals) {
			applyPreviewGlobals(globals);
		}
	});
	channel.on(STORY_CHANGED, resetPreviewScroll);

	applyPreviewGlobals(PREVIEW_GLOBAL_DEFAULTS);
	return true;
}

function initPreviewToolbarSync(): void {
	if (previewToolbarSyncReady) return;
	if (wirePreviewToolbarSync()) {
		previewToolbarSyncReady = true;
		return;
	}
	if (typeof document !== 'undefined') {
		document.addEventListener('DOMContentLoaded', () => initPreviewToolbarSync(), { once: true });
	}
}

/**
 * Theme-Editor channel bridge. The editor (a preview story) overrides `--color-*` /
 * `--border-radius-*` roles inline on `:root`; the manager's "Reset theme" toolbar button
 * (see `.storybook/manager.js`) needs to know when any override is active and be able to
 * clear them. Wire it once, lazily, when the channel is available.
 */
let themeChannelReady = false;
function setupThemeChannel(): void {
	if (themeChannelReady) return;
	const channel = addons.getChannel();
	if (!channel) return;
	themeChannelReady = true;
	channel.on(CH_RESET, () => {
		clearThemeOverrides();
		channel.emit(CH_OVERRIDES_CHANGED, 0);
	});
	channel.on(CH_STATE_REQUEST, () => channel.emit(CH_OVERRIDES_CHANGED, themeOverrideCount()));
}

initDocsAppearanceSync();
initPreviewToolbarSync();

const withAppShell: Decorator = (storyFn, context) => {
	// Scope pattern ids to this story, so a built Storybook produces the same ids
	// on every run (see `setUidScope`). Must run before `storyFn()`, which is what
	// calls `uid()`.
	setUidScope(context.id);
	// Gallery* stories (ids `…--gallery`, `…--gallery-phone`, …) may be taller than the
	// viewport: let the canvas scroll (rule in preview-head.html). Story view only — a
	// docs page already scrolls on <body>.
	document.documentElement.classList.toggle(
		'sb-gallery-canvas',
		context.viewMode === 'story' && /--gallery(-|$)/.test(context.id)
	);
	applyPreviewGlobals(context.globals);
	applyAppAppearance(resolveAppearance());
	// Channel may not be ready at preview module load — wire docs sync from the decorator too.
	initDocsAppearanceSync();
	initPreviewToolbarSync();
	// Keep the toolbar reset button in sync on every story view.
	setupThemeChannel();
	try {
		addons.getChannel().emit(CH_OVERRIDES_CHANGED, themeOverrideCount());
	} catch {
		/* channel not ready */
	}
	return storyFn();
};

const preview: Preview = {
	decorators: [withAppShell],
	// Gate every story on the canvas fonts being loaded. Patterns that measure DOM
	// geometry once at build time (Tabs' active-indicator width, etc.) otherwise
	// race the Inter `display=swap` re-flow and bake in fallback-font metrics,
	// which surfaces as a flaky few-px Chromatic diff. See `_helpers/fonts.ts`.
	//
	// Also gate on the theme stylesheet: when the `theme` global is not the
	// default (e.g. the Theme toolbar's classic toggle), the `#osui-theme` href
	// swap must not race the CSS download — a capture or first paint taken in
	// between would photograph the wrong theme. Loaders run before decorators
	// (and Chromatic awaits them); the decorator's own `applyTheme` call is then
	// a no-op (href already matches).
	loaders: [
		(context) =>
			Promise.all([
				waitForCanvasFonts(),
				applyTheme((context.globals.theme as string) ?? PREVIEW_GLOBAL_DEFAULTS.theme),
			]),
	],
	// UI-review tracking: every story starts as `ui-pending`. As a component's UI
	// is signed off, its meta opts out with `!ui-pending` and adds `ui-reviewed`
	// (see e.g. Accordion / Alert stories). Filter by either in the sidebar's tag menu.
	tags: ['ui-pending'],
	globalTypes: {
		theme: {
			description: 'Switch between the new token-based theme and the classic pre-migration CSS',
			defaultValue: 'new',
			toolbar: {
				title: 'Theme',
				icon: 'paintbrush',
				items: [
					{ value: 'new', title: 'New theme (tokens)' },
					{ value: 'classic', title: 'Classic theme' },
				],
				dynamicTitle: true,
			},
		},
		iconLibrary: {
			description: 'OutSystems UI icon font',
			defaultValue: 'Phosphor',
			toolbar: {
				title: 'Icons',
				icon: 'star',
				items: [
					{ value: 'Phosphor', title: 'Phosphor', icon: 'starhollow' },
					{ value: 'FontAwesome', title: 'FontAwesome', icon: 'star' },
				],
				dynamicTitle: true,
			},
		},
		accessibleFeatures: {
			description: 'Toggle the `has-accessible-features` body class (focus rings / a11y affordances)',
			defaultValue: 'off',
			toolbar: {
				title: 'A11y features',
				icon: 'accessibility',
				items: [
					{ value: 'off', title: 'has-accessible-features: off' },
					{ value: 'on', title: 'has-accessible-features: on' },
				],
				dynamicTitle: true,
			},
		},
		direction: {
			description: 'Toggle the `is-rtl` body class + `dir` attribute (right-to-left layout)',
			defaultValue: 'ltr',
			toolbar: {
				title: 'Direction',
				icon: 'mirror',
				items: [
					{ value: 'ltr', title: 'LTR (is-rtl: off)' },
					{ value: 'rtl', title: 'RTL (is-rtl: on)' },
				],
				dynamicTitle: true,
			},
		},
		colorScheme: {
			description:
				'Appearance. Dark adds the `.os-dark-theme` class to `<html>`; Light removes it (the default). Manual only — no OS detection. Note: `.os-dark-mode` is a separate signal-only class that reflects the system preference (`prefers-color-scheme: dark`) with no CSS effect.',
			defaultValue: 'light',
			toolbar: {
				title: 'Appearance',
				icon: 'contrast',
				items: [
					{ value: 'light', title: 'Light', icon: 'sun' },
					{ value: 'dark', title: 'Dark', icon: 'moon' },
				],
				dynamicTitle: true,
			},
		},
	},
	parameters: {
		layout: 'padded',
		chromatic: {
			// Allow-list: no story is snapshotted unless it opts in with
			// `chromatic: { disableSnapshot: false }` (ADR-0025, ROU-13257). Chromatic
			// bills a disabled story at zero, so the bill is the opted-in set × modes.
			// Each story file opts in only its `Gallery` story (plus a `Gallery*`
			// story per state that cannot share its canvas, e.g. the layouts'
			// tablet / phone galleries). Playground and the Docs-page examples
			// (`docs-example`) stay in Storybook for controls and documentation but
			// are not photographed. Storybook tags cannot drive Chromatic parameters,
			// which is why this is a parameter and not a tag.
			disableSnapshot: true,
			// Snapshot every opted-in story under the new theme, light AND dark
			// appearance. The keys inside each mode are Storybook globals — `theme` drives the
			// `#osui-theme` <link> swap above and `colorScheme` toggles
			// `.os-dark-theme` on `<html>` (same mechanism as the Appearance
			// toolbar). The classic pre-migration theme is NOT snapshotted — it is
			// a frozen baseline, so Chromatic runs against it only produced noise;
			// it stays available locally through the Theme toolbar toggle. The
			// remaining globals (direction, icons) keep their defaults, so this
			// doubles the snapshot count rather than crossing a matrix. PR builds
			// drop the dark mode unless labelled `chromatic-dark` (SNAPSHOT_DARK_MODE).
			modes: {
				new: { theme: 'new' },
				...(SNAPSHOT_DARK_MODE ? { 'new dark': { theme: 'new', colorScheme: 'dark' } } : {}),
			},
		},
		controls: {
			matchers: {
				color: /(background|color)$/i,
				date: /Date$/i,
			},
		},
		options: {
			// Plain JavaScript and self-contained on purpose — Storybook evaluates this
			// function from the preview SOURCE (no TypeScript syntax, no outer references). Same algorithm as
			// the built-in `order` sort; within one component, the Docs page comes first, then
			// the stories its page embeds (tagged `docs-example` — hidden from the sidebar by
			// main.ts, so this only orders the index), then the remaining stories in file order.
			storySort: (a, b) => {
				const ORDER = [
					'Welcome',
					'Getting Started',
					'Migration',
					'llms.txt',
					'Component Library',
					'Design system',
					[
						'Colors',
						'Typography',
						'Spacing',
						'Borders',
						'Shape',
						'Elevation',
						'Transitions',
						'CSS Architecture',
						'CSS API Reference',
						'Theme Editor',
					],
					'Patterns',
					['Content', 'Interaction', 'Navigation', 'Adaptive', 'Numbers', 'Utilities'],
					'Widgets',
					'Layouts',
					['Layout', 'Layout Blank', 'Side Menu', 'Top Menu', 'Foldable devices'],
				];
				if (a.title === b.title) {
					const rank = (e) => (e.type === 'docs' ? 0 : e.tags?.includes('docs-example') ? 1 : 2);
					return rank(a) - rank(b);
				}
				let order = ORDER;
				const pathA = a.title.trim().split(/\s*\/\s*/);
				const pathB = b.title.trim().split(/\s*\/\s*/);
				for (let depth = 0; pathA[depth] || pathB[depth]; depth++) {
					if (!pathA[depth]) return -1;
					if (!pathB[depth]) return 1;
					const nameA = pathA[depth];
					const nameB = pathB[depth];
					if (nameA !== nameB) {
						let indexA = order.indexOf(nameA);
						let indexB = order.indexOf(nameB);
						if (indexA === -1 && indexB === -1) return 0;
						if (indexA === -1) indexA = order.length;
						if (indexB === -1) indexB = order.length;
						return indexA - indexB;
					}
					const index = order.indexOf(nameA);
					const next = index !== -1 ? order[index + 1] : undefined;
					order = Array.isArray(next) ? next : [];
				}
				return 0;
			},
		},
	},
};

export default preview;
