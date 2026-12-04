import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';
import { labeledBoard, sectionedBoard } from '../_helpers/showcase';

/**
 * Button — the OutSystems platform **widget**, transcribed to static markup.
 *
 * This is not the real React component. The platform widget packages
 * (`@outsystems/runtime-*-js`) ship only on the internal Azure Artifacts feed and
 * this repository is public, so every Widgets story renders the exact DOM the
 * widget emits rather than mounting it — see docs-internal/adr/ADR-0009 for the
 * capture method and the refresh trigger.
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `button[data-button][type=button].<style>` — the `style` property becomes the
 *   className verbatim, and `enabled: false` becomes the `disabled` attribute.
 *
 * CSS contract: `.btn` and its variants from src/scss/03-widgets/_btn.scss.
 */
const meta: Meta = { title: 'Widgets/Button' };
export default meta;
type Story = StoryObj;

const btn = (style: string, label: string, disabled = false, icon = '') =>
	`<button data-button="" class="${style}" type="button"${disabled ? ' disabled=""' : ''}>${icon}${label}</button>`;

export const Variants: Story = {
	render: () =>
		renderStatic(`
			<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
				${btn('btn btn-primary', 'Primary')}
				${btn('btn', 'Secondary')}
				${btn('btn btn-cancel', 'Cancel')}
				${btn('btn btn-success', 'Confirm')}
				${btn('btn btn-error', 'Delete')}
				${btn('btn btn-primary', 'Disabled', true)}
			</div>`),
};

export const WithIcon: Story = {
	render: () =>
		renderStatic(`
			<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
				${btn('btn btn-primary', 'Primary', false, '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>')}
				${btn('btn', 'Secondary', false, '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>')}
				${btn('btn btn-cancel', 'Cancel', false, '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>')}
				${btn('btn btn-success', 'Confirm', false, '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>')}
				${btn('btn btn-error', 'Delete', false, '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>')}
				${btn('btn btn-primary', 'Disabled', true, '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>')}
			</div>`),
};

export const Sizes: Story = {
	render: () =>
		renderStatic(`
			<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
				${btn('btn btn-primary btn-small', 'Small', false)}
				${btn('btn btn-primary', 'Default', false)}
				${btn('btn btn-primary btn-large', 'Large', false)}
			</div>`),
};

const ICON = '<i class="ph ph-plus" aria-hidden="true" data-icon=""></i>';
const STYLES: Array<[string, string]> = [
	['btn btn-primary', 'Primary'],
	['btn', 'Secondary'],
	['btn btn-cancel', 'Cancel'],
	['btn btn-success', 'Confirm'],
	['btn btn-error', 'Delete'],
];

/** A button carrying a `data-pseudo` hook so the addon can force a state on it. */
const pseudoBtn = (style: string, label: string, pseudo: string) =>
	btn(style, label).replace('<button data-button=""', `<button data-button="" data-pseudo="${pseudo}"`);

/**
 * The one story Chromatic photographs for Button (light and dark): every style at rest,
 * with an icon and disabled; the three sizes; and each style hovered, pressed and
 * keyboard-focused, on one canvas. The Variants, WithIcon and Sizes stories above are
 * kept for browsing but are not snapshotted (project-wide `disableSnapshot: true` in
 * preview.ts, ADR-0025).
 *
 * Hover, active and focus are forced through `storybook-addon-pseudo-states`
 * (`data-pseudo` hooks): a static canvas cannot hold a pointer. The hover rules are
 * scoped to the `.desktop` body class, which preview.ts sets; the focus ring is
 * `:focus-visible`.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="btn-hover"]'],
			active: ['[data-pseudo="btn-active"]'],
			focusVisible: ['[data-pseudo="btn-focus"]'],
		},
	},
	render: () => {
		const row = (cells: Array<{ label: string; html: string }>) =>
			labeledBoard(cells, { direction: 'row', gap: 16, wrap: true });
		return renderStatic(
			sectionedBoard([
				{ title: 'Styles', board: row(STYLES.map(([style, label]) => ({ label, html: btn(style, label) }))) },
				{
					title: 'With icon',
					board: row(STYLES.map(([style, label]) => ({ label, html: btn(style, label, false, ICON) }))),
				},
				{
					title: 'Disabled',
					board: row(STYLES.map(([style, label]) => ({ label, html: btn(style, label, true) }))),
				},
				{
					title: 'Sizes',
					board: row([
						{ label: 'btn-small', html: btn('btn btn-primary btn-small', 'Small') },
						{ label: 'default', html: btn('btn btn-primary', 'Default') },
						{ label: 'btn-large', html: btn('btn btn-primary btn-large', 'Large') },
					]),
				},
				{
					title: 'Hover',
					board: row(STYLES.map(([style, label]) => ({ label, html: pseudoBtn(style, label, 'btn-hover') }))),
				},
				{
					title: 'Active (pressed)',
					board: row(
						STYLES.map(([style, label]) => ({ label, html: pseudoBtn(style, label, 'btn-active') }))
					),
				},
				{
					title: 'Focus (keyboard)',
					board: row(STYLES.map(([style, label]) => ({ label, html: pseudoBtn(style, label, 'btn-focus') }))),
				},
			]).outerHTML
		);
	},
};
