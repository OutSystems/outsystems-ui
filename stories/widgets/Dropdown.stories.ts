import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderPattern, renderStatic } from '../_helpers/osui';

/**
 * Dropdown — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * The widget has two modes and they emit different DOM. Captured from
 * @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *
 *   Custom (`dropdownMode: 1`) — a div-based control the platform drives itself:
 *     collapsed → `div[data-dropdown].dropdown-container`
 *                   > `div.dropdown-display[tabindex=0]` > `div.dropdown-display-content`
 *     expanded  → root gains `.dropdown-expanded.dropdown-expanded-down` and two siblings:
 *                   > `.dropdown-list` (inline `left`/`top`)
 *                       > `.scrollable-list.scrollable-list-with-scroll`
 *                           > `.dropdown-popup-row.drowpdown-empty-value-row` > `span`
 *                           > `.dropdown-popup-row(.dropdown-popup-row-selected)`
 *                   > `.dropdown-background-window` ← transparent click-catcher (z-index only)
 *
 *   Native (`dropdownMode: 0`) — a real `<select>`:
 *     `div[data-dropdown].dropdown-container#<id>-container`
 *       > `select.dropdown-display#<id>` > `option[value=-1|0..n]`
 *     The empty value is `value="-1"`; real options are indexed, not keyed by
 *     their own value. Being a native control it needs no re-wiring.
 *
 * `drowpdown-empty-value-row` is spelled that way by the platform. It is a
 * selector we may one day have to match, so it is reproduced verbatim, typo and
 * all — do not "fix" it here.
 *
 * Three deliberate departures from the raw capture, the only places this file is
 * not a byte-for-byte transcription:
 *   1. `id`s are real. The React harness stubbed the platform's id service, so the
 *      capture contained artefacts (`id=""`, `id="-container"`). No OUI selector
 *      targets an id, so real ids are safe and make `label[for]` work.
 *   2. The native `<select>` carries `selected` on its current option. React sets
 *      selection through the DOM `value` property, which never appears in
 *      `innerHTML` — so the capture lost it and static markup has to state it.
 *   3. `.dropdown-background-window` is `position: fixed` at full viewport size.
 *      It is invisible (the platform base layer gives it z-index and nothing
 *      else), but it is only added while expanded, exactly as the widget does it.
 */
const meta: Meta = {
	title: 'Widgets/Dropdown',
};
export default meta;
type Story = StoryObj;

const OPTIONS = ['Apple', 'Banana', 'Cherry'];
const EMPTY_LABEL = '-- Select --';

const nativeSelect = (
	id: string,
	selectedIndex: number,
	opts: { invalid?: boolean; disabled?: boolean; pseudo?: string } = {}
) => `
	<div id="${id}-container" class="dropdown-container${opts.invalid ? ' not-valid' : ''}" data-dropdown="">
		<select class="dropdown-display " aria-disabled="${opts.disabled ? 'true' : 'false'}" id="${id}"${
			opts.disabled ? ' disabled=""' : ''
		}${opts.pseudo ? ` data-pseudo="${opts.pseudo}"` : ''}>
			<option value="-1">${EMPTY_LABEL}</option>
			${OPTIONS.map((o, i) => `<option value="${i}"${i === selectedIndex ? ' selected=""' : ''}>${o}</option>`).join(
				'\n\t\t\t'
			)}
		</select>
	</div>`;

const customDisplay = (value: string, opts: { invalid?: boolean; pseudo?: string } = {}) => `
	<div data-dropdown="" class="dropdown-container${opts.invalid ? ' not-valid' : ''}">
		<div class="dropdown-display" tabindex="0"${opts.pseudo ? ` data-pseudo="${opts.pseudo}"` : ''}>
			<div class="dropdown-display-content">${value}</div>
		</div>
	</div>`;

/** The two nodes the widget appends while expanded, in the order it appends them. */
const customList = (selected: string, rowPseudo: Record<string, string> = {}) => `
	<div class="dropdown-list" style="left: 0px; top: 0px;">
		<div class="scrollable-list scrollable-list-with-scroll">
			<div class="dropdown-popup-row drowpdown-empty-value-row " tabindex="0"><span>${EMPTY_LABEL}</span></div>
			${OPTIONS.map((o) => {
				const pseudo = rowPseudo[o] ? ` data-pseudo="${rowPseudo[o]}"` : '';
				return o === selected
					? `<div class="dropdown-popup-row dropdown-popup-row-selected" tabindex="0"${pseudo}>${o}</div>`
					: `<div class="dropdown-popup-row"${pseudo}>${o}</div>`;
			}).join('\n\t\t\t')}
		</div>
	</div>
	<div class="dropdown-background-window" style="width: 100%; height: 100%; position: fixed; top: 0px; left: 0px;"></div>`;

/**
 * Both modes side by side. The custom one is re-wired: expand on click, pick a
 * row, collapse on the background click-catcher — the same three class/DOM
 * mutations the widget makes, and nothing more. The native `<select>` is a real
 * form control and already works.
 */
export const Default: Story = {
	render: () =>
		renderPattern(
			`<div style="display:flex;gap:40px;padding:20px;position:relative;">
				<div style="flex:1;overflow:visible;position:relative;">
					<h3>Custom (Mode 1)</h3>
					${customDisplay('Banana')}
				</div>
				<div style="flex:1;">
					<h3>Native (Mode 0)</h3>
					${nativeSelect('dropdown-native', 1)}
				</div>
			</div>`,
			(root) => {
				const container = root.querySelector<HTMLElement>('[data-dropdown]')!;
				const display = container.querySelector<HTMLElement>('.dropdown-display')!;
				const content = container.querySelector<HTMLElement>('.dropdown-display-content')!;

				const collapse = (): void => {
					container.className = 'dropdown-container';
					container.querySelector('.dropdown-list')?.remove();
					container.querySelector('.dropdown-background-window')?.remove();
				};

				const expand = (): void => {
					container.className = 'dropdown-container dropdown-expanded dropdown-expanded-down';
					container.insertAdjacentHTML('beforeend', customList(content.textContent ?? ''));

					for (const row of container.querySelectorAll<HTMLElement>('.dropdown-popup-row')) {
						row.addEventListener('click', () => {
							// Empty-value row clears the display, as the widget's emptyValue does.
							content.textContent = row.classList.contains('drowpdown-empty-value-row')
								? EMPTY_LABEL
								: (row.textContent ?? '');
							collapse();
						});
					}
					// The widget collapses through its own in-DOM click-catcher, not a
					// document listener — so there is nothing to tear down here.
					container
						.querySelector<HTMLElement>('.dropdown-background-window')!
						.addEventListener('click', collapse);
				};

				display.addEventListener('click', () =>
					container.classList.contains('dropdown-expanded') ? collapse() : expand()
				);
			}
		),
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

/**
 * The one story Chromatic photographs for the Dropdown widget (light and dark), both
 * modes. Collapsed: resting, hover, keyboard focus and invalid (`not-valid` on the
 * container), plus a disabled native `<select>`. Custom mode pinned open, the state that
 * carries the bulk of `_dropdown.scss` (`.dropdown-list`, `.dropdown-popup-row(-selected)`,
 * `.scrollable-list`), with one row hovered and one keyboard-focused. The former
 * `CustomExpanded` story is folded in here (ADR-0025).
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks) on `.dropdown-display:hover` / `:focus-visible` and
 * `.dropdown-popup-row:hover` / `:focus-visible`. The open list's
 * `.dropdown-background-window` is kept as the widget appends it: it is transparent.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="dropdown-hover"]'],
			focusVisible: ['[data-pseudo="dropdown-focus"]'],
		},
	},
	render: () =>
		renderStatic(`
			<div style="display:flex;flex-direction:column;gap:32px;">
				${grid([
					cell('Custom · resting', customDisplay('Banana')),
					cell('Custom · hover', customDisplay('Banana', { pseudo: 'dropdown-hover' })),
					cell('Custom · keyboard focus', customDisplay('Banana', { pseudo: 'dropdown-focus' })),
					cell('Custom · invalid', customDisplay(EMPTY_LABEL, { invalid: true })),
				])}
				${grid([
					cell('Native · selected', nativeSelect('dd-gallery-native', 1)),
					cell('Native · empty value', nativeSelect('dd-gallery-native-empty', -1)),
					cell('Native · hover', nativeSelect('dd-gallery-native-hover', 1, { pseudo: 'dropdown-hover' })),
					cell(
						'Native · keyboard focus',
						nativeSelect('dd-gallery-native-focus', 1, { pseudo: 'dropdown-focus' })
					),
					cell('Native · disabled', nativeSelect('dd-gallery-native-disabled', 1, { disabled: true })),
					cell('Native · invalid', nativeSelect('dd-gallery-native-invalid', -1, { invalid: true })),
				])}
				${cell(
					'Custom · expanded (row hover on Apple, keyboard focus on Cherry)',
					`<div style="position:relative;height:220px;width:280px;">
						<div data-dropdown="" class="dropdown-container dropdown-expanded dropdown-expanded-down">
							<div class="dropdown-display" tabindex="0">
								<div class="dropdown-display-content">Banana</div>
							</div>
							${customList('Banana', { Apple: 'dropdown-hover', Cherry: 'dropdown-focus' })}
						</div>
					</div>`
				)}
			</div>`),
};
