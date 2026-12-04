import type { Meta, StoryObj } from '@storybook/html-vite';
import { createAndInit, osuiRoot, renderPattern, uid } from './_helpers/osui';
import { extendedClassArgType } from './_helpers/lowcode';
import { labeledBoard } from './_helpers/showcase';

/**
 * Search — a lightweight wrapper; its build() is a no-op stub, the markup is the search input itself.
 *
 * The icon is painted by `.osui-search .osui-search__input > span::after` (ODC) and by a
 * background image on `.osui-search__input input` (O11), so the Input widget has to sit in
 * that span. Hover is the input widget's `:hover` border (`--osui-input-hover-border-color`).
 *
 * Controls mirror the low-code input parameters of the `Search` block:
 *   ExtendedClass → extra classes on the `.osui-search` root (applied by the pattern at build)
 */
const meta: Meta = {
	title: 'Patterns/Interaction/Search',
};
export default meta;

type Story = StoryObj;

type SearchArgs = { extendedClass: string };

function searchField(id: string, value = '', pseudo = ''): string {
	const valueAttr = value ? ` value="${value}"` : '';
	const pseudoAttr = pseudo ? ` data-pseudo="${pseudo}"` : '';
	return `
		<div ${osuiRoot(id)} class="osui-search"${pseudoAttr} style="width:280px;">
			<div class="osui-search__input">
				<span class="input-text">
					<input class="form-control" type="search" placeholder="Search…" data-input${valueAttr} />
				</span>
			</div>
		</div>`;
}

/** One Search instance: Create → Initialize → register Dispose, with the given ExtendedClass. */
function renderSearch(value = '', extendedClass = ''): HTMLElement {
	const id = uid('search');
	return renderPattern(searchField(id, value), (_root, register) =>
		createAndInit('SearchAPI', id, { ExtendedClass: extendedClass }, register)
	);
}

export const Playground: StoryObj<SearchArgs> = {
	args: { extendedClass: '' },
	argTypes: { extendedClass: extendedClassArgType },
	render: ({ extendedClass }) => renderSearch('', extendedClass),
};

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'The Search block wraps an Input widget and paints the magnifying-glass icon inside it. Bind the Input to a text variable and filter on its OnChange.',
			},
		},
	},
	render: () => renderSearch(),
};

export const PrefilledValue: Story = {
	tags: ['docs-example'],
	name: 'Pre-filled value',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'When the bound variable already holds a term, the Input renders it next to the icon — the pattern adds no state class of its own, so the filled look is the Input widget’s.',
			},
		},
	},
	render: () => renderSearch('Quarterly invoices'),
};

export const RoundShape: Story = {
	tags: ['docs-example'],
	name: 'Round shape',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Set ExtendedClass to `shape-round` to apply the round border-radius profile to the search field, the usual look for a header search.',
			},
		},
	},
	render: () => renderSearch('', 'shape-round'),
};

/**
 * The one story Chromatic photographs for Search (light and dark): resting, filled,
 * hovered and keyboard-focused fields, plus the round shape, on one canvas. Playground
 * and the Docs-page examples above are not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks on the `.osui-search` root): a static canvas cannot hold a pointer or a caret.
 * Both looks are the Input widget's own rules (`.form-control[data-input]:hover` and
 * `:focus-visible`); Search adds no state class of its own, so "filled" is just a value.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="search-hover"] .form-control[data-input]'],
			focusVisible: ['[data-pseudo="search-focus"] .form-control[data-input]'],
		},
	},
	render: () => {
		const cells: ReadonlyArray<{ label: string; value?: string; pseudo?: string; extendedClass?: string }> = [
			{ label: 'Default' },
			{ label: 'Filled, unfocused', value: 'Invoices' },
			{ label: 'Hover', pseudo: 'search-hover' },
			{ label: 'Focus', pseudo: 'search-focus' },
			{ label: 'Round shape (shape-round)', extendedClass: 'shape-round' },
			{ label: 'Round shape, filled', value: 'Invoices', extendedClass: 'shape-round' },
		];
		const instances = cells.map((cell) => ({ ...cell, id: uid('search') }));
		const board = labeledBoard(
			instances.map((cell) => ({ label: cell.label, html: searchField(cell.id, cell.value, cell.pseudo) })),
			{ direction: 'row', gap: 32, wrap: true }
		);
		return renderPattern(board.outerHTML, (_root, register) =>
			instances.forEach((cell) =>
				createAndInit('SearchAPI', cell.id, { ExtendedClass: cell.extendedClass ?? '' }, register)
			)
		);
	},
};
