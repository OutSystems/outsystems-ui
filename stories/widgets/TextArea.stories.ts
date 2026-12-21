import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Text Area — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `span` > `textarea[data-textarea].<style>[rows][placeholder][maxlength]`
 *
 * `textLines` becomes `rows`. Unlike Input the wrapper `<span>` carries no
 * `.input-text` class — a real asymmetry in the widget, reproduced as emitted.
 *
 * CSS contract: `[data-textarea]` from
 * src/scss/03-widgets/_inputs-and-textareas.scss. Note the platform base layer
 * styles `[data-input]` but not `[data-textarea]`, so this control's look is
 * entirely OUI's.
 */
const meta: Meta = {
	title: 'Widgets/Text Area',
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
	render: () =>
		renderStatic(`
			<span>
				<textarea data-textarea="" class="form-control" rows="3" placeholder="Write a comment…"
					maxlength="500"></textarea>
			</span>`),
};

/** One labelled gallery cell. */
const cell = (label: string, inner: string): string => `
	<div style="display:flex;flex-direction:column;gap:8px;min-width:240px;">
		<code style="font:12px/1.4 monospace;opacity:.7;">${label}</code>
		${inner}
	</div>`;

/** Lays the cells out as a wrapping grid. */
const grid = (cells: string[]): string =>
	`<div style="display:flex;flex-wrap:wrap;gap:24px 32px;align-items:flex-start;">${cells.join('')}</div>`;

/** The captured Text Area DOM with the attributes / classes a given state adds. */
const textarea = (opts: { value?: string; extra?: string; cls?: string; message?: string } = {}): string => `
	<span>
		<textarea data-textarea="" class="form-control${opts.cls ? ` ${opts.cls}` : ''}" rows="3"
			placeholder="Write a comment…" maxlength="500"${opts.extra ?? ''}>${opts.value ?? ''}</textarea>${
				opts.message ? `<span class="validation-message">${opts.message}</span>` : ''
			}
	</span>`;

/**
 * The one story Chromatic photographs for the Text Area (light and dark): empty with
 * its placeholder, filled, hover, keyboard focus, disabled, and invalid at rest and
 * focused. The invalid cells carry the `not-valid` class and the
 * `span.validation-message` the platform appends after the textarea.
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks) on `.form-control[data-textarea]:hover` / `:focus-visible`.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="textarea-hover"]'],
			focusVisible: ['[data-pseudo="textarea-focus"]'],
		},
	},
	render: () =>
		renderStatic(
			grid([
				cell('Empty · placeholder', textarea()),
				cell('Filled', textarea({ value: 'Looks good to me.' })),
				cell('Hover', textarea({ value: 'Looks good to me.', extra: ' data-pseudo="textarea-hover"' })),
				cell(
					'Keyboard focus',
					textarea({ value: 'Looks good to me.', extra: ' data-pseudo="textarea-focus"' })
				),
				cell('Disabled', textarea({ value: 'Looks good to me.', extra: ' disabled=""' })),
				cell('Invalid', textarea({ cls: 'not-valid', message: 'Required field' })),
				cell(
					'Invalid · keyboard focus',
					textarea({ cls: 'not-valid', message: 'Required field', extra: ' data-pseudo="textarea-focus"' })
				),
			])
		),
};
