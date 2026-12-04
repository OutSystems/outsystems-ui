import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Radio Group — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `div[data-radio-group].radio-group[role=radiogroup]`
 *     > `div`                                  ← the widget's own inner wrapper
 *       > `div[data-radio-button]`
 *           > `input[type=radio].radio-button[name][value][tabindex]`
 *           > `label[for]`
 *
 * Note the asymmetry with Checkbox and Switch: OUI styles the radio through the
 * `.radio-button` **class**, not a data attribute — the widget puts its `style`
 * property on the input's className. `[data-radio-button]` is the row wrapper.
 *
 * `id`/`for`/`name` are real here (the capture emitted `id="-input"` and `name=""`
 * because the harness stubbed the platform's id service). No OUI selector targets
 * an id, and real ones make the labels clickable and the group actually mutually
 * exclusive.
 *
 * CSS contract: src/scss/03-widgets/_radio-button.scss.
 */
const meta: Meta = {
	title: 'Widgets/Radio Group',
	tags: ['!ui-pending', 'ui-reviewed'],
};
export default meta;
type Story = StoryObj;

const radio = (value: string, label: string, selected: boolean, tabindex: number, group = 'radiogroup', extra = '') => `
		<div data-radio-button="">
			<input type="radio" id="${group}-${value}" class="radio-button" name="${group}" tabindex="${tabindex}"
				value="${value}"${selected ? ' checked=""' : ''}${extra}>
			<label for="${group}-${value}">${label}</label>
		</div>`;

export const Default: Story = {
	render: () =>
		renderStatic(`
			<div data-radio-group="" class="radio-group" role="radiogroup">
				<div>
					${radio('one', 'Option one', false, 0)}
					${radio('two', 'Option two', true, 0)}
					${radio('three', 'Option three', false, -1)}
				</div>
			</div>`),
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

/** One radio group, its own `name` so each gallery cell is mutually exclusive on its own. */
const group = (name: string, rows: string, invalid = false): string => `
	<div data-radio-group="" class="radio-group${invalid ? ' not-valid' : ''}" role="radiogroup">
		<div>${rows}</div>
	</div>`;

/**
 * The one story Chromatic photographs for the Radio Group (light and dark): the resting
 * group, hover on an unselected and a selected option, keyboard focus, disabled options
 * (unselected and selected) and the invalid group (`not-valid` on the group).
 *
 * Hover (`.radio-button:hover:before`) and focus (`.radio-button:focus-visible`) are
 * forced through `storybook-addon-pseudo-states` (`data-pseudo` hooks).
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="radio-hover"]'],
			focusVisible: ['[data-pseudo="radio-focus"]'],
		},
	},
	render: () =>
		renderStatic(
			grid([
				cell(
					'Default',
					group(
						'rg-default',
						radio('one', 'Option one', false, 0, 'rg-default') +
							radio('two', 'Option two', true, 0, 'rg-default') +
							radio('three', 'Option three', false, -1, 'rg-default')
					)
				),
				cell(
					'Hover · unselected, selected',
					group(
						'rg-hover',
						radio('one', 'Hover', false, 0, 'rg-hover', ' data-pseudo="radio-hover"') +
							radio('two', 'Hover, selected', true, 0, 'rg-hover', ' data-pseudo="radio-hover"')
					)
				),
				cell(
					'Keyboard focus',
					group(
						'rg-focus',
						radio('one', 'Option one', false, -1, 'rg-focus') +
							radio('two', 'Focused, selected', true, 0, 'rg-focus', ' data-pseudo="radio-focus"')
					)
				),
				cell(
					'Disabled',
					group(
						'rg-disabled',
						radio('one', 'Disabled', false, -1, 'rg-disabled', ' disabled=""') +
							radio('two', 'Disabled, selected', true, -1, 'rg-disabled', ' disabled=""')
					)
				),
				cell(
					'Invalid',
					group(
						'rg-invalid',
						radio('one', 'Option one', false, 0, 'rg-invalid') +
							radio('two', 'Option two', true, 0, 'rg-invalid'),
						true
					)
				),
			])
		),
};
