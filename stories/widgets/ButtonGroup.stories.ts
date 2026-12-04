import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderPattern, renderStatic } from '../_helpers/osui';
import { labeledBoard } from '../_helpers/showcase';

/**
 * Button Group — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `div[data-button-group].button-group[role=radiogroup]`
 *     > `div`                              ← the widget's own inner wrapper
 *       > `button[data-button-group-item].button-group-item[role=radio][aria-checked]`
 *
 * v3.0.0 visual contract: Figma node 20015249:20 — pill items on a neutral subtle
 * track; selected item is white with a default border, not primary-filled.
 *
 * CSS contract: src/scss/03-widgets/_button-group.scss, plus the flex layout the
 * platform base layer puts on `[data-button-group] > div`.
 */
const meta: Meta = {
	title: 'Widgets/Button Group',
	tags: ['!ui-pending', 'ui-reviewed'],
};
export default meta;
type Story = StoryObj;

const item = (label: string, selected: boolean, disabled = false, tabindex = 0) =>
	`<button data-button-group-item="" class="button-group-item${selected ? ' button-group-selected-item' : ''}"
		aria-checked="${selected}" role="radio" tabindex="${tabindex}"${disabled ? ' disabled=""' : ''}>${label}</button>`;

const group = (items: string, extraClass = '') =>
	`<div data-button-group="" class="button-group${extraClass ? ` ${extraClass}` : ''}" role="radiogroup">
		<div>${items}</div>
	</div>`;

const sixItems = (selectedIndex: number, disabled = false) =>
	Array.from({ length: 6 }, (_, i) => item('Button', i === selectedIndex, disabled, i === 0 ? 0 : -1)).join('');

export const Default: Story = {
	render: () =>
		renderPattern(group(item('Day', false) + item('Week', true) + item('Month', false)), (root) => {
			const items = [...root.querySelectorAll<HTMLElement>('[data-button-group-item]')];
			const select = (chosen: HTMLElement): void => {
				for (const el of items) {
					const isChosen = el === chosen;
					el.classList.toggle('button-group-selected-item', isChosen);
					el.setAttribute('aria-checked', String(isChosen));
				}
			};
			for (const el of items) {
				el.addEventListener('click', () => select(el));
			}
		}),
};

/** Adds a `data-pseudo` hook to the item at `index` so the addon can force a state on it. */
const withPseudo = (items: string, index: number, pseudo: string): string => {
	let n = -1;
	return items.replace(/<button data-button-group-item=""/g, (match) =>
		++n === index ? `${match} data-pseudo="${pseudo}"` : match
	);
};

/**
 * The one story Chromatic photographs for Button Group (light and dark): the selection
 * at the first, a middle and the last item, a single item, the disabled items (plain and
 * selected), and the hover (on an unselected and on the selected item) and keyboard-focus
 * states, on one canvas. Default is kept for the click behavior and is not snapshotted
 * (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks): a static canvas cannot hold a pointer. The hover rules are scoped to the
 * `.desktop` body class, which preview.ts sets; the focus ring is `:focus-visible`.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="bg-hover"]'],
			focusVisible: ['[data-pseudo="bg-focus"]'],
		},
	},
	render: () =>
		renderStatic(
			labeledBoard([
				{ label: 'selected: first', html: group(sixItems(0)) },
				{ label: 'selected: middle', html: group(sixItems(2)) },
				{ label: 'selected: last', html: group(sixItems(5)) },
				{ label: 'single item', html: group(item('Only', true)) },
				{
					label: 'enabled · selected disabled · disabled',
					html: group(
						item('Enabled', false) + item('Selected disabled', true, true) + item('Disabled', false, true)
					),
				},
				{
					label: 'hover: unselected · selected',
					html: group(
						withPseudo(
							withPseudo(
								item('Hover', false) + item('Selected', true) + item('Rest', false),
								0,
								'bg-hover'
							),
							1,
							'bg-hover'
						)
					),
				},
				{
					label: 'focus (keyboard)',
					html: group(
						withPseudo(item('Day', false) + item('Week', true) + item('Month', false), 0, 'bg-focus')
					),
				},
			]).outerHTML
		),
};
