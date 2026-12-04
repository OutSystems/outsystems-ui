import type { Meta, StoryObj } from '@storybook/html-vite';
import { createAndInit, osuiRoot, renderPattern, uid } from './_helpers/osui';

/**
 * Rating — root class is `.rating` (NOT `.osui-rating`). It generates its radio
 * inputs + `.rating-item` labels dynamically from `RatingScale`, cloning the
 * children of `.icon-states` into each star. Those children must be the three
 * state templates `.rating-item-filled` / `.rating-item-half` / `.rating-item-empty`
 * (each an `<i class="icon ph ph-star…">`); the CSS shows the right one per value.
 */
interface RatingArgs {
	ratingValue: number;
	ratingScale: number;
	isEdit: boolean;
}

const ICON_STATES = `
	<div class="icon-states">
		<div class="rating-item-filled"><i class="icon ph-fill ph-star"></i></div>
		<div class="rating-item-half"><i class="icon ph ph-star-half"></i></div>
		<div class="rating-item-empty"><i class="icon ph ph-star"></i></div>
	</div>`;

const meta: Meta<RatingArgs> = {
	title: 'Patterns/Numbers/Rating',
	argTypes: {
		ratingValue: {
			control: { type: 'number', min: 0, max: 5, step: 0.5 },
			name: 'RatingValue',
			description: 'Current rating; a fractional part from 0.3 to 0.7 renders a half-filled item.',
		},
		ratingScale: {
			control: { type: 'number', min: 1, max: 10 },
			name: 'RatingScale',
			description: 'Number of rating items.',
		},
		isEdit: {
			control: 'boolean',
			name: 'IsEdit',
			description: 'Lets the user change the rating; when False it is read-only.',
		},
	},
	args: { ratingValue: 3, ratingScale: 5, isEdit: true },
};
export default meta;

type Story = StoryObj<RatingArgs>;

function ratingMarkup(id: string, pseudo = ''): string {
	const pseudoAttr = pseudo ? ` data-pseudo="${pseudo}"` : '';
	return `
		<div ${osuiRoot(id)} class="rating"${pseudoAttr}>
			${ICON_STATES}
			<fieldset></fieldset>
		</div>`;
}

export const Playground: Story = {
	render: (args) => {
		const id = uid('rating');
		return renderPattern(ratingMarkup(id), (_root, register) =>
			createAndInit(
				'RatingAPI',
				id,
				{ RatingValue: args.ratingValue, RatingScale: args.ratingScale, IsEdit: args.isEdit, Size: '' },
				register
			)
		);
	},
};

// ─── Docs-page examples ──────────────────────────────────────────────────────

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Read-only (<code>IsEdit</code> False) with <code>RatingValue</code> 3.5 on the default <code>RatingScale</code> of 5 — the fractional part renders the fourth star half-filled.',
			},
		},
	},
	render: () => {
		const id = uid('rating');
		return renderPattern(ratingMarkup(id), (_root, register) =>
			createAndInit('RatingAPI', id, { RatingValue: 3.5, RatingScale: 5, IsEdit: false, Size: '' }, register)
		);
	},
};

export const Editable: Story = {
	tags: ['docs-example'],
	name: 'Editable',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>IsEdit</code> True — hover previews the score, a click or keyboard selection updates <code>RatingValue</code> and fires <code>OnSelect</code> with the new value.',
			},
		},
	},
	render: () => {
		const id = uid('rating');
		return renderPattern(ratingMarkup(id), (_root, register) =>
			createAndInit('RatingAPI', id, { RatingValue: 4, RatingScale: 5, IsEdit: true, Size: '' }, register)
		);
	},
};

/**
 * Default (no size class, 16px), Small (`.rating-small`, 12px) and Medium
 * (`.rating-medium`, 24px) at the same value, so the size difference is the only
 * thing that changes. An empty Size leaves the default; otherwise the class is
 * `rating-` plus `small` or `medium`.
 */
export const Sizes: Story = {
	tags: ['docs-example'],
	name: 'Sizes',
	parameters: {
		layout: 'padded',
		controls: { disable: true },
		docs: {
			description: {
				story: '<code>Size</code> Small (12px), empty (default, 16px) and Medium (24px) — the modifier becomes <code>.rating-small</code> / <code>.rating-medium</code> on the root.',
			},
		},
	},
	render: () => {
		const sizes = [
			{ label: 'Small', size: 'small' },
			{ label: 'Default', size: '' },
			{ label: 'Medium', size: 'medium' },
		] as const;
		const cells = sizes.map((size) => ({ ...size, id: uid('rating') }));
		const board = document.createElement('div');
		board.style.cssText = 'align-items:flex-start;display:flex;flex-wrap:wrap;gap:32px 64px;';
		for (const cell of cells) {
			const item = document.createElement('div');
			const label = document.createElement('div');
			label.textContent = cell.label;
			label.style.cssText =
				'color:var(--color-text-subtle);font-family:monospace;font-size:0.8125rem;margin-bottom:8px;';
			item.append(label);
			item.insertAdjacentHTML('beforeend', ratingMarkup(cell.id));
			board.append(item);
		}
		return renderPattern(board.outerHTML, (_root, register) => {
			for (const cell of cells) {
				createAndInit(
					'RatingAPI',
					cell.id,
					{ RatingValue: 3, RatingScale: 5, IsEdit: false, Size: cell.size },
					register
				);
			}
		});
	},
};

export const Scale: Story = {
	tags: ['docs-example'],
	name: 'Scale',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>RatingScale</code> 10 with <code>RatingValue</code> 7 — one item per point, up to 100; a scale of 1 is always read-only.',
			},
		},
	},
	render: () => {
		const id = uid('rating');
		return renderPattern(ratingMarkup(id), (_root, register) =>
			createAndInit('RatingAPI', id, { RatingValue: 7, RatingScale: 10, IsEdit: false, Size: '' }, register)
		);
	},
};

interface RatingCell {
	label: string;
	value: number;
	scale?: number;
	isEdit?: boolean;
	size?: '' | 'small' | 'medium';
	/** Story-only: forces a pseudo-state on the star input with this value. */
	force?: { state: 'hover' | 'focus-visible'; star: number };
}

/**
 * The one story Chromatic photographs for Rating (light and dark): sizes, a long
 * scale, read-only and editable values (whole and half), and the editable hover and
 * keyboard-focus previews, on one canvas. Playground and the Docs-page examples
 * above are not snapshotted (project-wide `disableSnapshot: true` in preview.ts,
 * ADR-0025).
 *
 * Hover and focus are forced with the `pseudo-hover` / `pseudo-focus-visible`
 * classes that `storybook-addon-pseudo-states` rewrites `:hover` / `:focus-visible`
 * to. The star inputs are generated by `Initialize`, after the addon has already
 * applied its selectors, so the classes are added in the init callback instead of
 * through `parameters.pseudo`; the hover preview also needs `:hover` on the root.
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () => {
		const cells: RatingCell[] = [
			{ label: 'Size small · 3', value: 3, size: 'small' },
			{ label: 'Size default · 3', value: 3 },
			{ label: 'Size medium · 3', value: 3, size: 'medium' },
			{ label: 'Read-only · half (3.5)', value: 3.5 },
			{ label: 'Scale 10 · 7', value: 7, scale: 10 },
			{ label: 'Editable · 4', value: 4, isEdit: true },
			{
				label: 'Editable · hover on star 4 (value 2)',
				value: 2,
				isEdit: true,
				force: { state: 'hover', star: 4 },
			},
			{
				label: 'Editable · keyboard focus on star 3 (value 3)',
				value: 3,
				isEdit: true,
				force: { state: 'focus-visible', star: 3 },
			},
			{ label: 'Empty · 0', value: 0 },
		];
		const instances = cells.map((cell) => ({ ...cell, id: uid('rating') }));
		const board = document.createElement('div');
		board.style.cssText = 'align-items:flex-start;display:flex;flex-wrap:wrap;gap:32px 64px;max-width:900px;';
		for (const cell of instances) {
			const item = document.createElement('div');
			const label = document.createElement('div');
			label.textContent = cell.label;
			label.style.cssText =
				'color:var(--color-text-subtle, #5c6470);font-family:monospace;font-size:0.8125rem;margin-bottom:8px;';
			item.append(label);
			item.insertAdjacentHTML('beforeend', ratingMarkup(cell.id));
			board.append(item);
		}
		return renderPattern(board.outerHTML, (root, register) => {
			for (const cell of instances) {
				createAndInit(
					'RatingAPI',
					cell.id,
					{
						RatingValue: cell.value,
						RatingScale: cell.scale ?? 5,
						IsEdit: cell.isEdit ?? false,
						Size: cell.size ?? '',
					},
					register
				);
				if (!cell.force) continue;
				const rating = root.querySelector<HTMLElement>(`[name="${cell.id}"]`);
				const input = rating?.querySelector<HTMLElement>(`input[value="${cell.force.star}"]`);
				input?.classList.add(`pseudo-${cell.force.state}`);
				if (cell.force.state === 'hover') rating?.classList.add('pseudo-hover');
			}
		});
	},
};
