/**
 * iPhone Duo device frames for the "Foldable devices" stories and docs page.
 *
 * Each frame renders a real native-layout screen (the same markup family as
 * `_helpers/phone.ts`) inside a device-sized box and sets the four
 * `--os-safe-area-*` custom properties inline on the frame. That is the same
 * variable the compiled bundle declares at `:root` and every layout rule reads,
 * so inside the frame the REAL compiled CSS (new or classic theme, light or
 * dark) resolves the simulated insets — nothing is mocked. The platform device
 * classes (`ios`, `phone` / `tablet`, `portrait` / `landscape`) go on the frame
 * element, not on `<body>`, so several poses can share one docs page; the
 * library only uses them as descendant context.
 *
 * Inset values are measured, not published: Apple documents no numeric
 * `env(safe-area-inset-*)` values for the iPhone Duo. The numbers below were
 * read from the Xcode 27.1 simulator (safearea.info and the project's own
 * probe, 2026-12-15) and are labelled as such on the docs page.
 *
 * The frame is scaled with `transform: scale()` inside a sized wrapper, so
 * `getComputedStyle` still reports the unscaled pixel values the readout
 * (`wireDuoReadout`) shows, and the transform doubles as the containing block
 * for any `position: fixed` content (same trick as `_helpers/phone.ts`).
 */
import { phoneList } from './phone';

export const DUO_FRAME_CLASS = 'osui-duo-frame';

/** Safe-area insets of one pose, in CSS px (physical sides — they never mirror). */
export interface DuoInsets {
	top: number;
	right: number;
	bottom: number;
	left: number;
}

/** One pose of the device: window geometry, insets and the platform classes it gets. */
export interface DuoPose {
	id: string;
	/** Human label, used by captions and the Playground control. */
	label: string;
	/** Which physical display is active. */
	display: 'outer' | 'inner';
	/** Window size in CSS px (one Split View pane uses `paneWidth`). */
	width: number;
	height: number;
	insets: DuoInsets;
	/** Device classes the platform would set on `<body>`; here they go on the frame. */
	deviceClasses: string;
	/** Camera dot, unscaled px from the frame's top-left; outer display only (the inner camera hides when idle). */
	camera?: { x: number; y: number; size: number };
	/** Top-right reserved region of the inner display (status + hidden camera), drawn as a tint. */
	reservedTopRight?: { width: number; height: number };
	/** One-line note shown in tables. */
	note: string;
}

/**
 * The poses the stories exercise. Window sizes and insets from the Xcode 27.1
 * simulator (closed = outer display, open = inner display); the side column is
 * 84px, the inner top band 82px, the home indicator 34px.
 */
export const DUO_POSES: readonly DuoPose[] = [
	{
		id: 'outer-portrait',
		label: 'Outer · portrait',
		display: 'outer',
		width: 466,
		height: 678,
		insets: { top: 0, right: 84, bottom: 34, left: 0 },
		deviceClasses: 'ios phone portrait',
		camera: { x: 399.67, y: 29.33, size: 37 },
		note: 'The default closed pose: system controls and the camera share an 84px column on the right.',
	},
	{
		id: 'outer-landscape-right',
		label: 'Outer · landscape (column right)',
		display: 'outer',
		width: 678,
		height: 466,
		insets: { top: 0, right: 84, bottom: 34, left: 0 },
		deviceClasses: 'ios phone landscape',
		camera: { x: 611.67, y: 399.67, size: 37 },
		note: 'Landscape with the camera corner on the right.',
	},
	{
		id: 'outer-landscape-left',
		label: 'Outer · landscape (column left)',
		display: 'outer',
		width: 678,
		height: 466,
		insets: { top: 0, right: 0, bottom: 34, left: 84 },
		deviceClasses: 'ios phone landscape',
		camera: { x: 29.33, y: 29.33, size: 37 },
		note: 'Turn the closed device the other way and the 84px flips to the left edge — live, no reload.',
	},
	{
		id: 'inner-portrait',
		label: 'Inner · portrait',
		display: 'inner',
		width: 669,
		height: 951,
		insets: { top: 82, right: 0, bottom: 34, left: 0 },
		deviceClasses: 'ios phone portrait',
		reservedTopRight: { width: 144, height: 82 },
		note: 'Open and upright: horizontal bars, an 82px top inset, no side inset. The inner camera stays hidden.',
	},
	{
		id: 'inner-landscape',
		label: 'Inner · landscape',
		display: 'inner',
		width: 951,
		height: 669,
		insets: { top: 0, right: 84, bottom: 34, left: 0 },
		deviceClasses: 'ios tablet landscape',
		reservedTopRight: { width: 84, height: 124 },
		note: 'Open and sideways: the bars go back to the side. At 951px wide the platform classes it as a tablet.',
	},
] as const;

/** The two Split View panes of the inner display in landscape (plus a 13.5px division). */
export const DUO_SPLIT_PANES: { left: DuoPose; right: DuoPose; division: number } = {
	division: 13.5,
	left: {
		id: 'split-left',
		label: 'Split View · left pane',
		display: 'inner',
		width: 469,
		height: 669,
		insets: { top: 0, right: 0, bottom: 34, left: 0 },
		deviceClasses: 'ios phone portrait',
		note: 'The left app gets no side inset — the system column belongs to the right app.',
	},
	right: {
		id: 'split-right',
		label: 'Split View · right pane',
		display: 'inner',
		width: 469,
		height: 669,
		insets: { top: 0, right: 84, bottom: 34, left: 0 },
		deviceClasses: 'ios phone portrait',
		note: 'The right app carries the 84px column: each window reports its own insets.',
	},
};

/** Pose lookup for the Playground control. */
export const DUO_POSE_BY_ID: Record<string, DuoPose> = Object.fromEntries(DUO_POSES.map((p) => [p.id, p]));

// ─── Screens ───────────────────────────────────────────────────────────────────

const BAR_ITEMS: Array<[label: string, icon: string]> = [
	['Home', 'ph-house'],
	['Orders', 'ph-package'],
	['Alerts', 'ph-bell'],
	['Profile', 'ph-user'],
];

const SCREEN_ROWS: Array<[title: string, meta: string]> = [
	['Order #4821', 'Shipped · arrives Thursday'],
	['Order #4817', 'Processing'],
	['Order #4790', 'Delivered 12 March'],
	['Order #4766', 'Delivered 2 March'],
];

function bottomBar(activeIndex = 0): string {
	return `
		<div class="bottom-bar-wrapper">
			<div class="bottom-bar" style="height: 100%;">
				${BAR_ITEMS.map(
					([label, icon], i) => `
				<div class="${i === activeIndex ? 'active' : ''}">
					<div class="bottom-bar-item">
						<div class="placeholder-empty bottom-bar-item-icon" style="text-align: center;"><i class="icon ph ${icon}"></i></div>
						<div class="placeholder-empty bottom-bar-item-text" style="text-align: center;">${label}</div>
					</div>
				</div>`
				).join('')}
			</div>
		</div>`;
}

/** Screen variants a frame can host. */
export type DuoScreen = 'standard' | 'blank' | 'full-bleed';

export interface DuoScreenOptions {
	/** Which screen to render; defaults to `standard`. */
	screen?: DuoScreen;
	/** Title in the native header (standard screen only). */
	title?: string;
	/** Markup for the MainContent placeholder; defaults to a sample order list. */
	content?: string;
}

/** A splash-like board used by the blank and full-bleed screens. */
function splashContent(label: string): string {
	return `
		<div class="osui-duo-splash">
			<div class="osui-duo-splash__art" aria-hidden="true"></div>
			<h1 class="heading3" style="margin: 0;">Northwind</h1>
			<p style="margin: 0; text-align: center;">${label}</p>
			<button type="button" class="btn btn-primary">Get started</button>
		</div>`;
}

/**
 * A native-layout screen for a Duo frame: the same `.layout.layout-native`
 * skeleton as `_helpers/phone.ts`, with a header, a scrolling MainContent and a
 * Bottom Bar in the layout's Bottom placeholder.
 *
 * @param options screen variant, title and content
 * @returns the layout markup (goes inside {@link duoFrame})
 */
export function duoNativeScreen(options: DuoScreenOptions = {}): string {
	const { screen = 'standard', title = 'Orders', content } = options;

	if (screen === 'blank' || screen === 'full-bleed') {
		const fullBleed = screen === 'full-bleed';
		return `
		<div class="layout layout-native blank${fullBleed ? ' screen-splash' : ''}">
			<div class="main">
				<div class="content">
					<div class="main-content" role="main">
						${splashContent(
							fullBleed
								? 'Full-bleed splash: the content side knobs are reset to 0, so this board reaches both edges.'
								: 'Blank layout: the content side knobs still deliver the inset, so this board clears the camera column.'
						)}
					</div>
				</div>
			</div>
		</div>`;
	}

	return `
		<div class="layout layout-native layout-top">
			<div class="main">
				<div class="header">
					<div class="header-top">
						<div class="header-top-content display-flex align-items-center full-height">
							<div class="header-left"><i class="icon ph ph-list" aria-hidden="true" style="font-size: 24px;"></i></div>
							<h1 class="header-title">${title}</h1>
							<div class="header-right"><span class="osui-duo-action" aria-hidden="true"></span></div>
						</div>
					</div>
				</div>
				<div class="content">
					<div class="main-content" role="main">${content ?? phoneList(SCREEN_ROWS)}</div>
				</div>
				<div class="content-bottom">
					<div class="footer">${bottomBar()}</div>
				</div>
			</div>
		</div>`;
}

// ─── Frames ────────────────────────────────────────────────────────────────────

export interface DuoFrameOptions {
	/** Render scale; defaults to 0.55. The inner box keeps the real px size. */
	scale?: number;
	/** Draw the translucent inset bands and the safe-area outline; defaults to true. */
	showInsets?: boolean;
	/** Draw the camera, reserved regions and home indicator; defaults to true. */
	showHardware?: boolean;
	/** Report all four insets as 0 (an app built with an older SDK, or no viewport-fit=cover). */
	insetsOff?: boolean;
	/** Extra class on the frame — the hook recipe CSS is scoped to. */
	frameClass?: string;
	/** Caption under the device; defaults to the pose label. `''` hides it. */
	caption?: string;
	/** Add a readout target under the device (filled by {@link wireDuoReadout}). */
	withReadout?: boolean;
}

function insetStyle(insets: DuoInsets, off: boolean): string {
	const v = (n: number) => `${off ? 0 : n}px`;
	return (
		`--os-safe-area-top: ${v(insets.top)}; --os-safe-area-right: ${v(insets.right)}; ` +
		`--os-safe-area-bottom: ${v(insets.bottom)}; --os-safe-area-left: ${v(insets.left)};`
	);
}

function hardwareOverlay(pose: DuoPose): string {
	const camera = pose.camera
		? `<div class="osui-duo-hw__camera" style="left: ${pose.camera.x}px; top: ${pose.camera.y}px; width: ${pose.camera.size}px; height: ${pose.camera.size}px;"></div>`
		: '';
	const reserved = pose.reservedTopRight
		? `<div class="osui-duo-hw__reserved" style="width: ${pose.reservedTopRight.width}px; height: ${pose.reservedTopRight.height}px;"></div>`
		: '';
	return `<div class="osui-duo-hw" aria-hidden="true">${camera}${reserved}<div class="osui-duo-hw__home"></div></div>`;
}

function insetOverlay(): string {
	// The bands read the SAME --os-safe-area-* variables the library reads, so
	// they always show what the layout actually received (including insetsOff).
	return `
		<div class="osui-duo-insets" aria-hidden="true">
			<div class="osui-duo-insets__band osui-duo-insets__band--top"></div>
			<div class="osui-duo-insets__band osui-duo-insets__band--right"></div>
			<div class="osui-duo-insets__band osui-duo-insets__band--bottom"></div>
			<div class="osui-duo-insets__band osui-duo-insets__band--left"></div>
			<div class="osui-duo-insets__safe"></div>
		</div>`;
}

/** The frame element itself (no scale wrapper) — shared by {@link duoFrame} and {@link duoSplitViewFrame}. */
function frameElement(pose: DuoPose, screenHtml: string, options: DuoFrameOptions): string {
	const { showInsets = true, showHardware = true, insetsOff = false, frameClass = '' } = options;
	return `
		<div class="${DUO_FRAME_CLASS} ${pose.deviceClasses}${frameClass ? ` ${frameClass}` : ''}"
			data-pose="${pose.id}"
			style="width: ${pose.width}px; height: ${pose.height}px; ${insetStyle(pose.insets, insetsOff)}">
			<div class="osui-duo-screen">${screenHtml}</div>
			${showInsets ? insetOverlay() : ''}
			${showHardware ? hardwareOverlay(pose) : ''}
		</div>`;
}

function deviceShell(pose: { width: number; height: number }, frameHtml: string, options: DuoFrameOptions): string {
	const { scale = 0.55, caption, withReadout = false } = options;
	const w = Math.round(pose.width * scale);
	const h = Math.round(pose.height * scale);
	return `
		<figure class="osui-duo-device" style="width: ${w}px;">
			<div class="osui-duo-bezel" style="width: ${w}px; height: ${h}px;">
				<div class="osui-duo-scaled" style="transform: scale(${scale}); width: ${pose.width}px; height: ${pose.height}px;">
					${frameHtml}
				</div>
			</div>
			${caption === '' ? '' : `<figcaption class="osui-duo-caption">${caption ?? ''}</figcaption>`}
			${withReadout ? '<div class="osui-duo-readout" data-duo-readout></div>' : ''}
		</figure>`;
}

/**
 * One iPhone Duo pose rendering a native-layout screen, scaled and framed.
 *
 * @param pose one of {@link DUO_POSES} (or a Split View pane)
 * @param screenHtml the layout markup, usually {@link duoNativeScreen}
 * @param options scale, overlays, caption, readout, recipe hook class
 * @returns markup for `renderStatic` / `renderPattern`
 */
export function duoFrame(pose: DuoPose, screenHtml: string, options: DuoFrameOptions = {}): string {
	return deviceShell(pose, frameElement(pose, screenHtml, options), {
		caption: pose.label,
		...options,
	});
}

/**
 * The inner display in landscape with two app windows side by side (Split View)
 * and the fold division between them. Each pane is its own frame with its own
 * insets, exactly as the system reports them per window.
 *
 * @param leftHtml the left app's layout markup
 * @param rightHtml the right app's layout markup
 * @param options scale and overlay toggles (applied to both panes)
 * @returns markup for `renderStatic` / `renderPattern`
 */
export function duoSplitViewFrame(leftHtml: string, rightHtml: string, options: DuoFrameOptions = {}): string {
	const { left, right, division } = DUO_SPLIT_PANES;
	const display = { width: left.width + division + right.width, height: left.height };
	const inner = `
		<div class="osui-duo-split" style="width: ${display.width}px; height: ${display.height}px;">
			${frameElement(left, leftHtml, options)}
			<div class="osui-duo-split__fold" style="width: ${division}px;" aria-hidden="true"></div>
			${frameElement(right, rightHtml, options)}
		</div>`;
	return deviceShell(display, inner, {
		caption: 'Inner display · Split View (left pane 0 side inset, right pane 84px right)',
		...options,
	});
}

// ─── Readout ───────────────────────────────────────────────────────────────────

/**
 * Fill every `[data-duo-readout]` under `root` with the measured result of the
 * sibling frame: the insets the frame reports and the computed side paddings of
 * the three bands. Values come from `getComputedStyle`, so they prove what the
 * loaded stylesheet (new or classic theme) actually resolved.
 *
 * @param root the story root (from `renderPattern`'s init)
 */
export function wireDuoReadout(root: HTMLElement): void {
	root.querySelectorAll<HTMLElement>('[data-duo-readout]').forEach((out) => {
		const device = out.closest('.osui-duo-device');
		const frame = device?.querySelector<HTMLElement>(`.${DUO_FRAME_CLASS}`);
		if (!frame) return;
		const cs = getComputedStyle(frame);
		const inset = (side: string) => cs.getPropertyValue(`--os-safe-area-${side}`).trim() || '0px';
		const pad = (selector: string) => {
			const el = frame.querySelector<HTMLElement>(selector);
			if (!el) return null;
			const s = getComputedStyle(el);
			return `${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} ${s.paddingLeft}`;
		};
		const rows: Array<[string, string | null]> = [
			['--os-safe-area-* (t r b l)', `${inset('top')} ${inset('right')} ${inset('bottom')} ${inset('left')}`],
			['.header padding', pad('.header')],
			['.main-content padding', pad('.main-content')],
			['.bottom-bar-wrapper padding', pad('.bottom-bar-wrapper')],
		];
		// DOM nodes and textContent only: the values are computed-style text, never markup.
		const table = document.createElement('table');
		rows.filter(([, value]) => value !== null).forEach(([label, value]) => {
			const tr = table.insertRow();
			tr.insertCell().textContent = label;
			const code = document.createElement('code');
			code.textContent = value;
			tr.insertCell().appendChild(code);
		});
		out.replaceChildren(table);
	});
}

// ─── Recipes ───────────────────────────────────────────────────────────────────

/** One docs recipe: app-level CSS shown on the page AND injected (scoped) into its example. */
export interface DuoRecipe {
	/** Rules as [selector, declarations] — declarations shared by both renderings. */
	rules: Array<[selector: string, decls: string]>;
}

/** Render a recipe as the app-level CSS the docs page displays. */
export function recipeCode(recipe: DuoRecipe): string {
	return recipe.rules.map(([selector, decls]) => `${selector} {\n${decls}\n}`).join('\n\n');
}

/**
 * Render a recipe scoped to one frame, for injection as a `<style>` inside that
 * example. The frame carries the device classes, so a selector starting with
 * `.portrait` / `.phone` is re-anchored onto the frame itself; anything else is
 * nested under it. This keeps one example's CSS from leaking into the other
 * frames on the same docs page.
 *
 * @param recipe the recipe
 * @param marker the `frameClass` the target frame carries
 * @returns a `<style>` tag with the scoped rules
 */
export function recipeStyleTag(recipe: DuoRecipe, marker: string): string {
	const frame = `.${DUO_FRAME_CLASS}.${marker}`;
	const scoped = recipe.rules
		.map(([selector, decls]) => {
			const scopedSelector = /^\.(portrait|landscape|phone|tablet|ios)\b/.test(selector)
				? `${frame}${selector}`
				: `${frame} ${selector}`;
			return `${scopedSelector} {\n${decls}\n}`;
		})
		.join('\n');
	return `<style>${scoped}</style>`;
}

/**
 * Full-bleed screen: reset the content side knobs so a splash/onboarding screen
 * uses the whole width (the documented ADR-0027 opt-out). `screen-splash` stands
 * in for the layout's ExtendedClass.
 */
export const RECIPE_FULL_BLEED: DuoRecipe = {
	rules: [
		[
			'.layout.layout-native.screen-splash',
			'\t--osui-layout-content-padding-left: 0px;\n\t--osui-layout-content-padding-right: 0px;',
		],
	],
};

/** Pin a custom floating control to the free corner: compose the insets into the offsets. */
export const RECIPE_PINNED_CONTROLS: DuoRecipe = {
	rules: [
		[
			'.my-fab',
			'\tposition: fixed;\n\tright: calc(var(--os-safe-area-right) + 16px);\n' +
				'\tbottom: calc(var(--bottom-bar-size) + var(--os-safe-area-bottom) + 16px);',
		],
	],
};

/** The same control pinned naively — what NOT to do (it lands under the camera column). */
export const RECIPE_PINNED_CONTROLS_WRONG: DuoRecipe = {
	rules: [['.my-fab', '\tposition: fixed;\n\tright: 16px;\n\tbottom: calc(var(--bottom-bar-size) + 16px);']],
};

/** Markup for the pinned-control examples (one FAB per frame, styled by the recipe). */
export function fabMarkup(): string {
	return '<button type="button" class="my-fab btn btn-primary" aria-label="New order"><i class="icon ph ph-plus"></i></button>';
}
