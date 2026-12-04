import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Table Records — the OutSystems platform **widget** (`TableRecords` from
 * `@outsystems/runtime-widgets-js`) is an iterator bound to `source: IList`,
 * rendering `headerRow`/`row` placeholder content per record. Mounting it for
 * real would require mocking that list + placeholder plumbing, so — same as
 * List (see Widgets/List) — this is a CSS-only render of the DOM/class
 * contract the widget ships from src/scss/03-widgets/_table.scss:
 *   `table.table[role=grid]` > `thead > tr.table-header > th(.sortable.sorted + .sortable-icon)`;
 *   `tbody > tr.table-row(.table-row-selected|.table-row-stripping) > td[data-header](.table-cell-secondary)`.
 */
const meta: Meta = {
	title: 'Widgets/Table',
};
export default meta;
type Story = StoryObj;

const row = (name: string, status: string, email: string) => `
	<tr class="table-row table-row-stripping">
		<td data-header="Name">${name}</td>
		<td data-header="Status">${status}</td>
		<td data-header="Email" class="table-cell-secondary">${email}</td>
	</tr>`;

export const Default: Story = {
	render: () =>
		renderStatic(`
			<table class="table" role="grid" style="width:100%;max-width:560px;">
				<thead>
					<tr class="table-header">
						<th class="sortable sorted" tabindex="0">Name<div class="sortable-icon"></div></th>
						<th class="sortable" tabindex="0">Status<div class="sortable-icon"></div></th>
						<th>Email</th>
					</tr>
				</thead>
				<tbody>
					${row('John Doe', 'Active', 'john@example.com')}
					${row('Jane Smith', 'Inactive', 'jane@example.com')}
					${row('Bob Johnson', 'Active', 'bob@example.com')}
					${row('Alice Brown', 'Active', 'alice@example.com')}
					${row('James Sullivan', 'Active', 'james@example.com')}
					${row('William Cullen', 'Active', 'william@example.com')}
					${row('Amanda Lawrence', 'Active', 'amanda@example.com')}
				</tbody>
			</table>`),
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

/** A row with the classes and pseudo hook a given state adds. */
const stateRow = (name: string, status: string, email: string, cls = '', pseudo = '') => `
	<tr class="table-row${cls ? ` ${cls}` : ''}"${pseudo ? ` data-pseudo="${pseudo}"` : ''}>
		<td data-header="Name">${name}</td>
		<td data-header="Status">${status}</td>
		<td data-header="Email" class="table-cell-secondary">${email}</td>
	</tr>`;

/**
 * The one story Chromatic photographs for the Table widget (light and dark): the striped
 * table of Default, then a plain table whose rows show rest, hover and selected
 * (`table-row-selected`), with its sortable headers sorted, hovered and keyboard-focused.
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks) on `.table-row:hover td`, `.desktop .table-header th.sortable:hover` and
 * `th.sortable:focus-visible` (the preview sets the `.desktop` body class).
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="table-hover"]'],
			focusVisible: ['[data-pseudo="table-focus"]'],
		},
	},
	render: () =>
		renderStatic(`
			<div style="display:flex;flex-direction:column;gap:32px;">
				${cell(
					'Striped rows',
					`<table class="table" role="grid" style="width:100%;max-width:560px;">
						<thead>
							<tr class="table-header">
								<th class="sortable sorted" tabindex="0">Name<div class="sortable-icon"></div></th>
								<th class="sortable" tabindex="0">Status<div class="sortable-icon"></div></th>
								<th>Email</th>
							</tr>
						</thead>
						<tbody>
							${row('John Doe', 'Active', 'john@example.com')}
							${row('Jane Smith', 'Inactive', 'jane@example.com')}
							${row('Bob Johnson', 'Active', 'bob@example.com')}
							${row('Alice Brown', 'Active', 'alice@example.com')}
						</tbody>
					</table>`
				)}
				${cell(
					'Row states: rest, hover, selected · header: sorted, hover, keyboard focus',
					`<table class="table" role="grid" style="width:100%;max-width:560px;">
						<thead>
							<tr class="table-header">
								<th class="sortable sorted" tabindex="0">Name<div class="sortable-icon"></div></th>
								<th class="sortable" tabindex="0" data-pseudo="table-hover">Status<div class="sortable-icon"></div></th>
								<th class="sortable" tabindex="0" data-pseudo="table-focus">Email<div class="sortable-icon"></div></th>
							</tr>
						</thead>
						<tbody>
							${stateRow('Rest', 'Active', 'rest@example.com')}
							${stateRow('Hover', 'Active', 'hover@example.com', '', 'table-hover')}
							${stateRow('Selected', 'Active', 'selected@example.com', 'table-row-selected')}
						</tbody>
					</table>`
				)}
			</div>`),
};
