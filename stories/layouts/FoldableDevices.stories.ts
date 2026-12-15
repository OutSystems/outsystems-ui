import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderPattern, renderStatic } from '../_helpers/osui';
import {
	DUO_POSES,
	DUO_POSE_BY_ID,
	type DuoFrameOptions,
	type DuoScreen,
	duoFrame,
	duoNativeScreen,
	duoSplitViewFrame,
	fabMarkup,
	RECIPE_FULL_BLEED,
	RECIPE_PINNED_CONTROLS,
	RECIPE_PINNED_CONTROLS_WRONG,
	recipeStyleTag,
	wireDuoReadout,
} from '../_helpers/duo';

/**
 * Foldable devices — how the native layout behaves on the iPhone Duo, driven by
 * the device's safe-area insets alone (ADR-0027: no detection, no orientation
 * gate). Each story renders a real `.layout.layout-native` screen inside a
 * device frame that sets the four `--os-safe-area-*` custom properties to the
 * values measured per pose in the Xcode 27.1 simulator, so the loaded OUI
 * stylesheet (new or classic theme, light or dark) resolves the exact CSS an
 * app resolves on the device. The translucent red bands and the dashed outline
 * draw the same variables the library reads.
 *
 * No library code runs here beyond the compiled CSS: the layouts are low-code
 * blocks with no `*API.Create` to drive (same as the other Layouts stories).
 */
interface Args {
	pose: string;
	screen: DuoScreen;
	simulateInsets: boolean;
	showInsets: boolean;
	showHardware: boolean;
	zoom: number;
}

const POSE_OPTIONS = [...DUO_POSES.map((p) => p.id), 'split-view'];
const POSE_LABELS = Object.fromEntries([
	...DUO_POSES.map((p) => [p.id, p.label]),
	['split-view', 'Inner · Split View (two windows)'],
]);

const meta: Meta<Args> = {
	title: 'Layouts/Foldable devices',
	argTypes: {
		pose: {
			name: 'Pose (story)',
			control: { type: 'select', labels: POSE_LABELS },
			options: POSE_OPTIONS,
			description:
				'Story-only. The device pose: window size, the measured `--os-safe-area-*` insets and the `ios` / `phone` / `tablet` / `portrait` / `landscape` classes the platform would set.',
		},
		screen: {
			name: 'Screen (story)',
			control: 'inline-radio',
			options: ['standard', 'blank', 'full-bleed'],
			description:
				'Story-only. `standard` is a native layout with header, list and Bottom Bar; `blank` is a blank layout (its content still gets the inset); `full-bleed` is the blank layout with the documented opt-out (`--osui-layout-content-padding-left/right: 0px`).',
		},
		simulateInsets: {
			name: 'Insets reported (story)',
			control: 'boolean',
			description:
				'Story-only. Off simulates an app whose insets read 0 — built with the iOS 26 SDK or earlier, or missing `viewport-fit=cover`.',
		},
		showInsets: {
			name: 'Show inset bands (story)',
			control: 'boolean',
			description: 'Story-only. Draws the four insets and the safe-area outline over the screen.',
		},
		showHardware: {
			name: 'Show system UI (story)',
			control: 'boolean',
			description: 'Story-only. Draws the camera, the reserved regions and the home indicator.',
		},
		zoom: {
			name: 'Zoom (story)',
			control: { type: 'range', min: 0.3, max: 1, step: 0.05 },
			description: 'Story-only. Frame scale; measurements stay unscaled.',
		},
	},
	args: {
		pose: 'outer-portrait',
		screen: 'standard',
		simulateInsets: true,
		showInsets: true,
		showHardware: true,
		zoom: 0.6,
	},
};
export default meta;

type Story = StoryObj<Args>;

const FULL_BLEED_MARKER = 'duo-rx-fullbleed';
const FAB_MARKER = 'duo-rx-fab';
const FAB_WRONG_MARKER = 'duo-rx-fab-wrong';

/** The recipe styles an args combination needs, scoped to its marker class. */
function recipeStyles(args: Args): { styles: string; frameClass: string } {
	const parts: string[] = [];
	const classes: string[] = [];
	if (args.screen === 'full-bleed') {
		parts.push(recipeStyleTag(RECIPE_FULL_BLEED, FULL_BLEED_MARKER));
		classes.push(FULL_BLEED_MARKER);
	}
	return { styles: parts.join(''), frameClass: classes.join(' ') };
}

function playgroundMarkup(args: Args): string {
	const { styles, frameClass } = recipeStyles(args);
	// URL args reach here unchecked: fall back to a known pose and clamp the zoom.
	const pose = DUO_POSE_BY_ID[args.pose] ?? DUO_POSES[0];
	const zoom = Math.min(1, Math.max(0.3, Number(args.zoom) || 0.6));
	const options: DuoFrameOptions = {
		scale: zoom,
		showInsets: args.showInsets,
		showHardware: args.showHardware,
		insetsOff: !args.simulateInsets,
		frameClass,
		withReadout: true,
	};
	const screen = () => duoNativeScreen({ screen: args.screen });
	const device =
		args.pose === 'split-view' ? duoSplitViewFrame(screen(), screen(), options) : duoFrame(pose, screen(), options);
	return `${styles}<div class="osui-duo-board">${device}</div>`;
}

export const Playground: Story = {
	render: (args) => renderPattern(playgroundMarkup(args), (root) => wireDuoReadout(root)),
};

// ─── Docs-page examples (tag `docs-example`: built, embeddable, out of the sidebar) ──

const EXAMPLE_SCALE = 0.5;

export const OuterDisplay: Story = {
	tags: ['docs-example'],
	name: 'Outer display',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'The closed device in portrait: the system controls and the camera share an 84px column that arrives as <code>env(safe-area-inset-right)</code> — a side inset, never a top one. The header, content and bottom bar pad it while their backgrounds stay edge to edge.',
			},
		},
	},
	render: () =>
		renderStatic(
			`<div class="osui-duo-board">
				${duoFrame(DUO_POSE_BY_ID['outer-portrait'], duoNativeScreen(), { scale: EXAMPLE_SCALE })}
			</div>`
		),
};

export const Rotation: Story = {
	tags: ['docs-example'],
	name: 'Rotation flips the side',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'The camera column follows the hardware: turn the closed device and the 84px inset moves from the right edge to the left, live. The insets are physical values — pad each edge independently and never copy one side to the other.',
			},
		},
	},
	render: () =>
		renderStatic(
			`<div class="osui-duo-board">
				${duoFrame(DUO_POSE_BY_ID['outer-landscape-right'], duoNativeScreen(), { scale: EXAMPLE_SCALE })}
				${duoFrame(DUO_POSE_BY_ID['outer-landscape-left'], duoNativeScreen(), { scale: EXAMPLE_SCALE })}
			</div>`
		),
};

export const InnerDisplay: Story = {
	tags: ['docs-example'],
	name: 'Inner display',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Open, the larger display takes over. Upright it reports a plain 82px top inset (and stays a <code>phone</code> at 669px wide); sideways the bars return to the side as an 84px right inset, and at 951px wide the platform classes it as a <code>tablet</code>.',
			},
		},
	},
	render: () =>
		renderStatic(
			`<div class="osui-duo-board">
				${duoFrame(DUO_POSE_BY_ID['inner-portrait'], duoNativeScreen(), { scale: 0.38 })}
				${duoFrame(DUO_POSE_BY_ID['inner-landscape'], duoNativeScreen(), { scale: 0.38 })}
			</div>`
		),
};

export const SplitView: Story = {
	tags: ['docs-example'],
	name: 'Split View',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Two apps share the inner display, each in a 469px window with its own insets: the left pane reports no side inset, the right pane carries the 84px column. Pose-independent CSS handles this for free — any screen-size detection would miss it.',
			},
		},
	},
	render: () =>
		renderStatic(
			`<div class="osui-duo-board">${duoSplitViewFrame(duoNativeScreen(), duoNativeScreen(), { scale: 0.45 })}</div>`
		),
};

export const FullBleed: Story = {
	tags: ['docs-example'],
	name: 'Blank layout and the full-bleed opt-out',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'A blank layout keeps the content inset, so a splash or onboarding board clears the camera column (left). A deliberately full-bleed design opts out per screen by resetting the two content side knobs on its layout (right).',
			},
		},
	},
	render: () =>
		renderStatic(
			`${recipeStyleTag(RECIPE_FULL_BLEED, FULL_BLEED_MARKER)}
			<div class="osui-duo-board">
				${duoFrame(DUO_POSE_BY_ID['outer-portrait'], duoNativeScreen({ screen: 'blank' }), { scale: EXAMPLE_SCALE })}
				${duoFrame(DUO_POSE_BY_ID['outer-portrait'], duoNativeScreen({ screen: 'full-bleed' }), {
					scale: EXAMPLE_SCALE,
					frameClass: FULL_BLEED_MARKER,
					caption: 'Outer · portrait — content knobs reset to 0',
				})}
			</div>`
		),
};

export const PinnedControls: Story = {
	tags: ['docs-example'],
	name: 'Pinned controls',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'A custom floating control pinned with a literal offset lands under the camera column (left). Compose the inset into the offset — <code>calc(var(--os-safe-area-right) + 16px)</code> — and it pins to the free corner in every pose (right).',
			},
		},
	},
	render: () =>
		renderStatic(
			`${recipeStyleTag(RECIPE_PINNED_CONTROLS_WRONG, FAB_WRONG_MARKER)}
			${recipeStyleTag(RECIPE_PINNED_CONTROLS, FAB_MARKER)}
			<div class="osui-duo-board">
				${duoFrame(DUO_POSE_BY_ID['outer-portrait'], duoNativeScreen() + fabMarkup(), {
					scale: EXAMPLE_SCALE,
					frameClass: FAB_WRONG_MARKER,
					caption: "Don't: right: 16px — under the camera column",
				})}
				${duoFrame(DUO_POSE_BY_ID['outer-portrait'], duoNativeScreen() + fabMarkup(), {
					scale: EXAMPLE_SCALE,
					frameClass: FAB_MARKER,
					caption: 'Do: right: calc(var(--os-safe-area-right) + 16px)',
				})}
			</div>`
		),
};

/**
 * The one story Chromatic photographs for Foldable devices (light and dark): every
 * pose plus Split View on one canvas, standard screen, overlays on. Playground and
 * the Docs-page examples above are not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025). The frames are static markup
 * styled by the compiled CSS, so there is no pseudo-state to force.
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderStatic(
			`<div class="osui-duo-board">
				${DUO_POSES.map((pose) => duoFrame(pose, duoNativeScreen(), { scale: 0.4 })).join('')}
				${duoSplitViewFrame(duoNativeScreen(), duoNativeScreen(), { scale: 0.4 })}
			</div>`
		),
};
