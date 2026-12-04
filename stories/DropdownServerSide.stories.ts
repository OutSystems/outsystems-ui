import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, osuiRoot, Patterns, renderPattern, uid, type Register } from './_helpers/osui';
import { labeledBoard } from './_helpers/showcase';

/**
 * Dropdown Server Side (+ DropdownServerSideItem) — the "Advanced" dropdown
 * where the options list is server-rendered (each option is its own block).
 * Here the list is emulated with static items (same data as the Dropdown
 * story); on the platform the items come from an aggregate.
 *
 * Runtime contract (Pattern/Dropdown/ServerSide + DropdownServerSideItem):
 *  • API: `DropdownAPI.Create(id, 'server-side', 'osui-components', configs)`.
 *  • Root `.osui-dropdown-serverside` (by `name=<id>`) must contain:
 *      .osui-dropdown-serverside__selected-values-wrapper  (click target)
 *      .osui-dropdown-serverside__balloon.osui-balloon     (positioned by the
 *        Balloon feature via FloatingUI; `osui-balloon` must be in the MARKUP —
 *        the framework doesn't add it) carrying `data-uniqueid=<id>` — items
 *        resolve their parent via `closest('.…__balloon')` → name/data-uniqueid
 *        → DropdownAPI.GetDropdownById.
 *      Inside the balloon: __balloon-container > __balloon-search (with an
 *      <input>), __balloon-content (options wrapper), __balloon-footer.
 *  • Each item: `.osui-dropdown-serverside-item` (by `name=<itemId>`) with an
 *    `__content` child; config `{ ItemId, IsSelected }`.
 *  • Call order: Create parent → Create items → Initialize parent → items.
 */

interface DropdownServerSideArgs {
	allowMultipleSelection: boolean;
	isDisabled: boolean;
}

const PLACEHOLDER = 'Choose a fruit';

const OPTIONS = [
	{ label: 'Apple', value: 'apple' },
	{ label: 'Banana', value: 'banana' },
	{ label: 'Cherry', value: 'cherry' },
];

const meta: Meta<DropdownServerSideArgs> = {
	title: 'Patterns/Advanced/Dropdown Server Side',
	argTypes: {
		allowMultipleSelection: {
			control: 'boolean',
			name: 'AllowMultipleSelection',
			description: 'Lets the user select more than one option.',
		},
		isDisabled: { control: 'boolean', name: 'IsDisabled', description: 'Renders the dropdown disabled.' },
	},
	args: { allowMultipleSelection: false, isDisabled: false },
};
export default meta;

type Story = StoryObj<DropdownServerSideArgs>;

/**
 * Labels of the currently-selected options, read off the item's balloon-content
 * siblings. Extracted from the click handler below to keep the callback chain
 * inside `render` shallow.
 */
function selectedLabels(item: Element): string[] {
	const content = item.closest('.osui-dropdown-serverside__balloon-content');
	return [...(content?.children ?? [])]
		.filter((it) => it.classList.contains('osui-dropdown-serverside-item--is-selected'))
		.map((it) => it.textContent!.trim());
}

/**
 * Emulate the server side: on the platform the screen's OnSelected action
 * re-renders the selected-values placeholder; here we just mirror the selected
 * item labels into the trigger text. Deferred a frame so the framework has
 * already applied `--is-selected` by the time we read it.
 */
function mirrorSelectionToTrigger(root: HTMLElement, textEl: HTMLElement, placeholder: string): void {
	root.querySelectorAll('.osui-dropdown-serverside-item').forEach((el) =>
		el.addEventListener('click', () =>
			requestAnimationFrame(() => {
				textEl.textContent = selectedLabels(el).join(', ') || placeholder;
			})
		)
	);
}

function serverSideMarkup(id: string, itemIds: string[], minHeight = 320, pseudo = ''): string {
	const items = OPTIONS.map(
		(o, i) => `
			<div ${osuiRoot(itemIds[i])} class="osui-dropdown-serverside-item" tabindex="0">
				<div class="osui-dropdown-serverside-item__content">${o.label}</div>
			</div>`
	).join('');

	return `
		<div style="max-width: 280px; min-height: ${minHeight}px;"${pseudo ? ` data-pseudo="${pseudo}"` : ''}>
			<div ${osuiRoot(id)} class="osui-dropdown-serverside">
				<div class="osui-dropdown-serverside__selected-values-wrapper" tabindex="0">
					<div class="osui-dropdown-serverside__selected-values">
						<span class="osui-dropdown-serverside__text">${PLACEHOLDER}</span>
					</div>
				</div>
				<div class="osui-dropdown-serverside__balloon osui-balloon" data-uniqueid="${id}">
					<div class="osui-dropdown-serverside__balloon-container">
						<div class="osui-dropdown-serverside__balloon-search">
							<input type="text" class="form-control" placeholder="Search…" />
						</div>
						<div class="osui-dropdown-serverside__balloon-content">${items}</div>
						<div class="osui-dropdown-serverside__balloon-footer"></div>
					</div>
				</div>
			</div>
		</div>`;
}

/**
 * Create parent → create items → initialize parent → items (the runtime call
 * order). `selected` pre-selects options by value via the items' `IsSelected`.
 */
function initServerSide(
	id: string,
	itemIds: string[],
	args: DropdownServerSideArgs,
	register: Register,
	selected: string[] = []
): void {
	const P = Patterns();
	P.DropdownAPI.Create(
		id,
		'server-side',
		'osui-components',
		cfg({ AllowMultipleSelection: args.allowMultipleSelection, IsDisabled: args.isDisabled })
	);
	itemIds.forEach((itemId, i) =>
		P.DropdownServerSideItemAPI.Create(
			itemId,
			cfg({ ItemId: OPTIONS[i].value, IsSelected: selected.includes(OPTIONS[i].value) })
		)
	);
	P.DropdownAPI.Initialize(id);
	itemIds.forEach((itemId) => P.DropdownServerSideItemAPI.Initialize(itemId));
	register(() => {
		itemIds.forEach((itemId) => P.DropdownServerSideItemAPI.Dispose?.(itemId));
		P.DropdownAPI.Dispose?.(id);
	});
}

export const Playground: Story = {
	render: (args) => {
		const id = uid('dropdown-ss');
		const itemIds = OPTIONS.map(() => uid('dropdown-ss-item'));
		return renderPattern(serverSideMarkup(id, itemIds), (root, register) => {
			initServerSide(id, itemIds, args, register);
			const textEl = root.querySelector('.osui-dropdown-serverside__text') as HTMLElement;
			mirrorSelectionToTrigger(root, textEl, PLACEHOLDER);
		});
	},
};

/** One server-side dropdown with the trigger mirroring the selection, initialised exactly like the Playground. */
function docsServerSide(args: DropdownServerSideArgs): HTMLElement {
	const id = uid('dropdown-ss');
	const itemIds = OPTIONS.map(() => uid('dropdown-ss-item'));
	return renderPattern(serverSideMarkup(id, itemIds), (root, register) => {
		initServerSide(id, itemIds, args, register);
		const textEl = root.querySelector('.osui-dropdown-serverside__text') as HTMLElement;
		mirrorSelectionToTrigger(root, textEl, PLACEHOLDER);
	});
}

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Single selection: the balloon holds a search input and one Dropdown Server Side Item per option; picking one fires its OnSelected event and closes the balloon.',
			},
		},
	},
	render: () => docsServerSide({ allowMultipleSelection: false, isDisabled: false }),
};

export const MultipleSelection: Story = {
	tags: ['docs-example'],
	name: 'Multiple selection',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'AllowMultipleSelection set to True: the balloon stays open after each pick and every selected item keeps its highlight.',
			},
		},
	},
	render: () => docsServerSide({ allowMultipleSelection: true, isDisabled: false }),
};

/** Enabled trigger next to the disabled (`IsDisabled: true`) one. */
export const States: Story = {
	tags: ['docs-example'],
	name: 'Disabled state',
	parameters: {
		controls: { disable: true },
		layout: 'padded',
		docs: {
			description: {
				story: 'IsDisabled set to True renders the trigger greyed out and the balloon never opens, next to the default enabled one.',
			},
		},
	},
	render: () => {
		const entries = [
			{ label: 'enabled', isDisabled: false },
			{ label: 'disabled', isDisabled: true },
		].map((v) => ({ ...v, id: uid('dropdown-ss'), itemIds: OPTIONS.map(() => uid('dropdown-ss-item')) }));
		const board = labeledBoard(
			entries.map(({ label, id, itemIds }) => ({ label, html: serverSideMarkup(id, itemIds) })),
			{ direction: 'row', wrap: true }
		);
		return renderPattern(board.outerHTML, (_root, register) => {
			for (const { id, itemIds, isDisabled } of entries) {
				initServerSide(id, itemIds, { allowMultipleSelection: false, isDisabled }, register);
			}
		});
	},
};

/**
 * The one story Chromatic photographs for Dropdown Server Side (light and dark): the
 * closed trigger at rest, hovered, with a selection, disabled and not valid, then the
 * balloon opened with no selection (one item hovered, one keyboard-focused), with one
 * option selected and, in multiple mode, with two. Playground and the Docs-page examples
 * above are not snapshotted (project-wide `disableSnapshot: true` in preview.ts,
 * ADR-0025).
 *
 * The balloons are opened with the public `Open` API; each is positioned by FloatingUI
 * next to its own trigger, so several open balloons tile on one canvas. Items are
 * pre-selected through their `IsSelected` config and the trigger text mirrors the
 * selection (the platform's OnSelected action would re-render it). Hover
 * (`.…__selected-values-wrapper:hover`, `.osui-dropdown-serverside-item:hover`) and the
 * item's keyboard focus (`:focus-visible`) are forced through
 * `storybook-addon-pseudo-states`; the not-valid cell goes through `SetValidation`.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, delay: 300 },
		controls: { disable: true },
		pseudo: {
			hover: [
				'[data-pseudo="dss-hover"] .osui-dropdown-serverside__selected-values-wrapper',
				'[data-pseudo="dss-open-states"] .osui-dropdown-serverside-item:first-child',
			],
			focusVisible: ['[data-pseudo="dss-open-states"] .osui-dropdown-serverside-item:last-child'],
		},
	},
	render: () => {
		type Variant = {
			label: string;
			multiple?: boolean;
			disabled?: boolean;
			invalid?: boolean;
			selected?: string[];
			open?: boolean;
			pseudo?: string;
		};
		const variants: Variant[] = [
			// Open cells first: FloatingUI flips a balloon above its trigger when the space
			// below runs out, so the open row sits at the top of the canvas.
			{ label: 'open · item hover (Apple), item focus (Cherry)', open: true, pseudo: 'dss-open-states' },
			{ label: 'open · single, one selected', open: true, selected: ['banana'] },
			{ label: 'open · multiple, two selected', open: true, multiple: true, selected: ['apple', 'cherry'] },
			{ label: 'default (placeholder)' },
			{ label: 'hover', pseudo: 'dss-hover' },
			{ label: 'one selected', selected: ['banana'] },
			{ label: 'disabled', disabled: true },
			{ label: 'not valid (SetValidation)', invalid: true },
		];
		const entries = variants.map((v) => ({
			...v,
			id: uid('dropdown-ss'),
			itemIds: OPTIONS.map(() => uid('dropdown-ss-item')),
		}));
		const board = labeledBoard(
			entries.map(({ label, id, itemIds, open, pseudo }) => ({
				label,
				html: `<div style="width:280px;">${serverSideMarkup(id, itemIds, open ? 260 : 0, pseudo)}</div>`,
			})),
			{ direction: 'row', gap: 32, wrap: true }
		);
		return renderPattern(board.outerHTML, (root, register) => {
			const P = Patterns();
			for (const { id, itemIds, multiple, disabled, selected } of entries) {
				initServerSide(
					id,
					itemIds,
					{ allowMultipleSelection: !!multiple, isDisabled: !!disabled },
					register,
					selected ?? []
				);
			}
			for (const { id, selected, invalid, open } of entries) {
				if (selected?.length) {
					const labels = OPTIONS.filter((o) => selected.includes(o.value)).map((o) => o.label);
					const textEl = root.querySelector<HTMLElement>(`[name="${id}"] .osui-dropdown-serverside__text`);
					if (textEl) textEl.textContent = labels.join(', ');
				}
				if (invalid) P.DropdownAPI.SetValidation(id, false, 'Select at least one option.');
				if (open) P.DropdownAPI.Open(id);
			}
		});
	},
};
