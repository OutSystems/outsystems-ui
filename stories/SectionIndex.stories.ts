import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, osuiRoot, Patterns, renderPattern, uid, type Register } from './_helpers/osui';

/**
 * SectionIndex — anchor-nav whose items (SectionIndexItem) smooth-scroll to a
 * target element identified by `ScrollToWidgetId`. We render real target
 * sections so the scroll targets resolve.
 *
 * Contract (src/scss/04-patterns/04-navigation/section-index/_sectionindex.scss):
 *   nav.osui-section-index[.osui-section-index--is-sticky]   rail + items; IsFixed adds the modifier
 *     .osui-section-index-item[data-item=<targetId>]        one per SectionIndexItem (Content placeholder)
 *       .osui-section-index-item--is-active                  set by the runtime on click / scroll
 *   <target id=…>.osui-section-index-item__target            scroll-margin offset written by the runtime
 */
interface SectionIndexArgs {
	smoothScrolling: boolean;
	isFixed: boolean;
}

type SectionCopy = { title: string; body: string };

const SECTIONS: SectionCopy[] = ['Introduction', 'Installation', 'Usage'].map((title) => ({
	title,
	body: `Content for ${title.toLowerCase()}.`,
}));

/** Account-settings page used by the docs examples — enough sections to need scrolling. */
const SETTINGS_SECTIONS: SectionCopy[] = [
	{ title: 'Profile', body: 'Your name, photo and the e-mail address other members see next to your activity.' },
	{ title: 'Notifications', body: 'Choose which events reach your inbox and which stay as in-app badges.' },
	{ title: 'Security', body: 'Two-factor authentication, active sessions and the recovery codes for your account.' },
	{ title: 'Billing', body: 'Plan, payment method and the invoices of the last twelve months.' },
	{ title: 'Integrations', body: 'Connected calendars, chat tools and the API tokens issued to them.' },
];

type SectionIndexConfigs = { SmoothScrolling: boolean; IsFixed: boolean };

/**
 * Index + target sections, initialised like the low-code blocks: SectionIndex first, then
 * one SectionIndexItem per section, each pointing at its target via `ScrollToWidgetId`.
 *
 * `layout` — `'split'` keeps the nav static beside a scrolling pane (the Playground);
 * `'scroll'` wraps nav and sections in ONE scroll container so `IsFixed` can stick the nav
 * (`position: sticky` only works inside the element that scrolls).
 */
function sectionIndexDemo(sections: readonly SectionCopy[], configs: SectionIndexConfigs, layout: 'split' | 'scroll') {
	const { template, init } = sectionIndexParts(sections, configs, layout);
	return renderPattern(template, (_root, register) => init(register));
}

/**
 * Markup and init of one index + its targets (see `sectionIndexDemo`). `pseudos[i]`
 * puts a `data-pseudo` hook on item `i`, for the gallery's forced states.
 */
function sectionIndexParts(
	sections: readonly SectionCopy[],
	configs: SectionIndexConfigs,
	layout: 'split' | 'scroll',
	pseudos: readonly string[] = [],
	maxHeight = 480
): { template: string; init: (register: Register) => void } {
	const id = uid('section-index');
	const itemIds = sections.map(() => uid('section-index-item'));
	const targetIds = sections.map(() => uid('section-target'));

	// No inline padding/cursor here — an inline style would beat the pattern's own
	// `padding: 8px 16px 8px 24px` (which is what insets the label from the rail) and
	// its `cursor: pointer`. Let _sectionindex.scss own the box.
	const items = sections
		.map(
			({ title }, i) =>
				`<div ${osuiRoot(itemIds[i])} class="osui-section-index-item" data-item="${targetIds[i]}"${
					pseudos[i] ? ` data-pseudo="${pseudos[i]}"` : ''
				}>${title}</div>`
		)
		.join('');
	const targets = sections
		.map(
			({ title, body }, i) =>
				`<section id="${targetIds[i]}" style="min-height:160px;padding:12px;border-bottom:1px solid var(--color-border-subtle);"><h3>${title}</h3><p>${body}</p></section>`
		)
		.join('');

	const nav = `<nav ${osuiRoot(id)} class="osui-section-index" style="flex:0 0 200px;align-self:flex-start;">${items}</nav>`;
	const template =
		layout === 'split'
			? `
			<div style="display:flex;gap:24px;" class="osui-main-content">
				${nav}
				<div style="flex:1;max-height:${maxHeight}px;overflow:auto;">${targets}</div>
			</div>`
			: `
			<div style="max-height:${maxHeight}px;overflow:auto;" class="osui-main-content">
				<div style="display:flex;gap:24px;align-items:flex-start;">
					${nav}
					<div style="flex:1;">${targets}</div>
				</div>
			</div>`;

	const init = (register: Register) => {
		const P = Patterns();
		P.SectionIndexAPI.Create(id, cfg(configs));
		itemIds.forEach((itemId, i) => P.SectionIndexItemAPI.Create(itemId, cfg({ ScrollToWidgetId: targetIds[i] })));
		P.SectionIndexAPI.Initialize(id);
		itemIds.forEach((itemId) => P.SectionIndexItemAPI.Initialize(itemId));
		register(() => {
			itemIds.forEach((itemId) => P.SectionIndexItemAPI.Dispose?.(itemId));
			P.SectionIndexAPI.Dispose?.(id);
		});
	};
	return { template, init };
}

const meta: Meta<SectionIndexArgs> = {
	title: 'Patterns/Navigation/Section Index',
	argTypes: {
		smoothScrolling: {
			control: 'boolean',
			name: 'SmoothScrolling',
			description: 'If True, navigation to the destination is animated.',
		},
		isFixed: {
			control: 'boolean',
			name: 'IsFixed',
			description: 'If True, the Section Index Pattern is always in the same position on the screen.',
		},
	},
	args: { smoothScrolling: true, isFixed: false },
};
export default meta;

type Story = StoryObj<SectionIndexArgs>;

export const Playground: Story = {
	render: (args) =>
		sectionIndexDemo(SECTIONS, { SmoothScrolling: args.smoothScrolling, IsFixed: args.isFixed }, 'split'),
};

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Block defaults — <code>SmoothScrolling</code> True, <code>IsFixed</code> False. Click an item to scroll its section into view; the runtime marks it <code>--is-active</code>.',
			},
		},
	},
	render: () => sectionIndexDemo(SETTINGS_SECTIONS, { SmoothScrolling: true, IsFixed: false }, 'split'),
};

export const FixedPosition: Story = {
	tags: ['docs-example'],
	name: 'Fixed position',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>IsFixed</code> True adds <code>.osui-section-index--is-sticky</code>: the index stays put while the content scrolls past it (here inside one scroll container holding both).',
			},
		},
	},
	render: () => sectionIndexDemo(SETTINGS_SECTIONS, { SmoothScrolling: true, IsFixed: true }, 'scroll'),
};

export const InstantScrolling: Story = {
	tags: ['docs-example'],
	name: 'Instant scrolling',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>SmoothScrolling</code> False jumps to the target section without animation — useful when the app honours a reduced-motion preference.',
			},
		},
	},
	render: () => sectionIndexDemo(SETTINGS_SECTIONS, { SmoothScrolling: false, IsFixed: false }, 'split'),
};

/**
 * The one story Chromatic photographs for Section Index (light and dark): the item
 * states (active, hovered, pressed, keyboard focus, resting) in a static index, and
 * the sticky (`IsFixed`) index with its active item hovered. Playground and the
 * Docs-page examples above are not snapshotted (project-wide `disableSnapshot: true`
 * in preview.ts, ADR-0025).
 *
 * Hover, press and focus are forced through `storybook-addon-pseudo-states`
 * (`data-pseudo` hooks on the items, which are static markup). The runtime marks an
 * item active only on click or scroll, so the gallery pins the first one with the
 * class the runtime would add.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="item-hover"]'],
			active: ['[data-pseudo="item-pressed"]'],
			focusVisible: ['[data-pseudo="item-focus"]'],
		},
	},
	render: () => {
		const sections: SectionCopy[] = ['Active', 'Hover', 'Pressed', 'Focus', 'Default'].map((title) => ({
			title,
			body: `${title} item target.`,
		}));
		const cells = [
			{
				label: 'IsFixed False · items: active, hover, pressed, focus, default',
				parts: sectionIndexParts(
					sections,
					{ SmoothScrolling: true, IsFixed: false },
					'split',
					['', 'item-hover', 'item-pressed', 'item-focus', ''],
					280
				),
			},
			{
				label: 'IsFixed True (--is-sticky) · active item hovered',
				parts: sectionIndexParts(
					SETTINGS_SECTIONS,
					{ SmoothScrolling: true, IsFixed: true },
					'scroll',
					['item-hover'],
					280
				),
			},
		];
		const board = cells
			.map(
				({ label, parts }) => `
				<div>
					<div style="color:var(--color-text-subtle, #5c6470);font-family:monospace;font-size:0.8125rem;margin-bottom:8px;">${label}</div>
					${parts.template}
				</div>`
			)
			.join('');
		return renderPattern(
			`<div style="display:flex;flex-direction:column;gap:32px;max-width:720px;">${board}</div>`,
			(root, register) => {
				cells.forEach(({ parts }) => parts.init(register));
				// The runtime marks an item active only on click or scroll; pin the first one.
				root.querySelectorAll('.osui-section-index').forEach((nav) =>
					nav.querySelector('.osui-section-index-item')?.classList.add('osui-section-index-item--is-active')
				);
			}
		);
	},
};
