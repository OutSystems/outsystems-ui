import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Input — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `span.input-text` > `input[data-input].<style>[type][placeholder][maxlength][aria-required]`
 *
 * The `span.input-text` wrapper is the widget's own — it is where the validation
 * message is appended at runtime, and OUI styles through it. `mandatory: true`
 * adds `required` plus `aria-required="true"` (see Widgets/Form).
 *
 * CSS contract: `.form-control[data-input]` from
 * src/scss/03-widgets/_inputs-and-textareas.scss.
 */
const meta: Meta = {
	title: 'Widgets/Input',
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
	render: () =>
		renderStatic(`
			<span class="input-text">
				<input data-input="" class="form-control" type="text" placeholder="Enter your name"
					aria-required="false" maxlength="100" value="">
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

/** The captured Input DOM with the attributes / classes a given state adds. */
const input = (opts: { value?: string; extra?: string; cls?: string; message?: string } = {}): string => `
	<span class="input-text">
		<input data-input="" class="form-control${opts.cls ? ` ${opts.cls}` : ''}" type="text"
			placeholder="Enter your name" aria-required="false" maxlength="100" value="${opts.value ?? ''}"${
				opts.extra ?? ''
			}>${opts.message ? `<span class="validation-message">${opts.message}</span>` : ''}
	</span>`;

/**
 * The one story Chromatic photographs for the Input (light and dark): empty with its
 * placeholder, filled, hover, keyboard focus, disabled, and invalid at rest and focused.
 * The invalid cells carry the `not-valid` class and the `span.validation-message` the
 * platform appends inside `span.input-text` when validation fails.
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks) on `.form-control[data-input]:hover` / `:focus-visible`.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="input-hover"]'],
			focusVisible: ['[data-pseudo="input-focus"]'],
		},
	},
	render: () =>
		renderStatic(
			grid([
				cell('Empty · placeholder', input()),
				cell('Filled', input({ value: 'Jane Doe' })),
				cell('Hover', input({ value: 'Jane Doe', extra: ' data-pseudo="input-hover"' })),
				cell('Keyboard focus', input({ value: 'Jane Doe', extra: ' data-pseudo="input-focus"' })),
				cell('Disabled', input({ value: 'Jane Doe', extra: ' disabled=""' })),
				cell('Invalid', input({ cls: 'not-valid', message: 'Required field' })),
				cell(
					'Invalid · keyboard focus',
					input({ cls: 'not-valid', message: 'Required field', extra: ' data-pseudo="input-focus"' })
				),
			])
		),
};
