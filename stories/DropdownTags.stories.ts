import type { Meta, StoryObj } from '@storybook/html-vite';
import { Patterns, renderPattern, uid } from './_helpers/osui';
import { dropdownMarkup, initDropdown, pinDropdownOpen } from './_helpers/dropdown';
import { labeledBoard } from './_helpers/showcase';

/**
 * Dropdown Tags — the tags-mode VirtualSelect dropdown (the low-code
 * `DropdownTags` block). Always multi-select; the selection renders as chips
 * (`showValueAsTags`). Split out of `Dropdown.stories.ts` — harness contract
 * in `_helpers/dropdown.ts`.
 */
interface DropdownTagsArgs {
	isDisabled: boolean;
}

const meta: Meta<DropdownTagsArgs> = {
	title: 'Patterns/Interaction/Dropdown Tags',
	argTypes: {
		isDisabled: {
			control: 'boolean',
			name: 'OptionalConfigs.IsDisabled',
			description: 'Renders the dropdown disabled.',
		},
	},
	args: { isDisabled: false },
};
export default meta;

type Story = StoryObj<DropdownTagsArgs>;

const TAGS_SELECTION = [
	{ label: 'Apple', value: 'apple' },
	{ label: 'Banana', value: 'banana' },
];

export const Playground: Story = {
	render: (args) => {
		const id = uid('dropdown-tags');
		return renderPattern(dropdownMarkup(id, 'tags'), (_root, register) =>
			initDropdown(id, 'tags', { IsDisabled: args.isDisabled }, register)
		);
	},
};

/** Product-like option set for the docs examples (the Playground keeps the shared fruit list). */
const SKILL_OPTIONS = [
	{ label: 'Accessibility', value: 'a11y' },
	{ label: 'Design systems', value: 'design-systems' },
	{ label: 'Prototyping', value: 'prototyping' },
	{ label: 'User research', value: 'user-research' },
	{ label: 'Visual design', value: 'visual-design' },
];

/** One tags-mode dropdown over `SKILL_OPTIONS`, initialised exactly like the Playground. */
function docsDropdownTags(configs: Record<string, unknown>): HTMLElement {
	const id = uid('dropdown-tags');
	return renderPattern(dropdownMarkup(id, 'tags'), (_root, register) =>
		initDropdown(id, 'tags', { OptionsList: SKILL_OPTIONS, Prompt: 'Add skills', ...configs }, register)
	);
}

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Always multi-select: tick options in the dropbox and each one becomes a chip in the control, removable from its own clear button.',
			},
		},
	},
	render: () => docsDropdownTags({}),
};

export const StartingSelection: Story = {
	tags: ['docs-example'],
	name: 'Starting selection',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'StartingSelection pre-selects options when the dropdown is built, so the control opens with chips instead of the Prompt.',
			},
		},
	},
	render: () =>
		docsDropdownTags({
			StartingSelection: [
				{ label: 'Accessibility', value: 'a11y' },
				{ label: 'Prototyping', value: 'prototyping' },
			],
		}),
};

/** Enabled next to disabled (`IsDisabled: true`). */
export const States: Story = {
	tags: ['docs-example'],
	name: 'Disabled state',
	parameters: {
		controls: { disable: true },
		layout: 'padded',
		docs: {
			description: {
				story: 'OptionalConfigs.IsDisabled set to True renders the control greyed out and non-interactive, next to the default enabled one.',
			},
		},
	},
	render: () => {
		const entries = [
			{ label: 'enabled', isDisabled: false },
			{ label: 'disabled', isDisabled: true },
		].map((v) => ({ ...v, id: uid('dropdown-tags') }));
		const board = labeledBoard(
			entries.map(({ label, id }) => ({
				label,
				html: `<div style="width:280px;">${dropdownMarkup(id, 'tags')}</div>`,
			})),
			{ direction: 'row', wrap: true }
		);
		return renderPattern(board.outerHTML, (_root, register) => {
			for (const { id, isDisabled } of entries) {
				initDropdown(id, 'tags', { IsDisabled: isDisabled }, register);
			}
		});
	},
};

/**
 * The one story Chromatic photographs for Dropdown Tags (light and dark): the closed
 * control at rest, hovered, keyboard-focused, with the selection as chips (and a chip's
 * clear button hovered), disabled with and without chips, and not valid, then the dropbox
 * pinned open with and without a selection. Playground and the Docs-page examples above
 * are not snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Open cells use VirtualSelect `keepAlwaysOpen` via `SetProviderConfigs` (see
 * `pinDropdownOpen`): `Open()` does not work on one canvas, each open steals focus and
 * closes the previous one. Hover (`.vscomp-toggle-button:hover`, the chip's
 * `.vscomp-value-tag-clear-button:hover`) and keyboard focus (`.vscomp-wrapper:focus` /
 * `:focus-visible`) are forced through `storybook-addon-pseudo-states`. The not-valid
 * cell goes through the public `SetValidation` API.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, delay: 300 },
		controls: { disable: true },
		pseudo: {
			hover: [
				'[data-pseudo="dropdown-tags-hover"] .vscomp-toggle-button',
				'[data-pseudo="dropdown-tags-chip-hover"] .vscomp-value-tag:first-child .vscomp-value-tag-clear-button',
			],
			focus: ['[data-pseudo="dropdown-tags-focus"] .vscomp-wrapper'],
			focusVisible: ['[data-pseudo="dropdown-tags-focus"] .vscomp-wrapper'],
		},
	},
	render: () => {
		type Variant = {
			label: string;
			configs?: Record<string, unknown>;
			open?: boolean;
			invalid?: boolean;
			pseudo?: string;
		};
		const variants: Variant[] = [
			{ label: 'default (prompt)' },
			{ label: 'hover', pseudo: 'dropdown-tags-hover' },
			{ label: 'keyboard focus', pseudo: 'dropdown-tags-focus' },
			{ label: 'selected (chips)', configs: { StartingSelection: TAGS_SELECTION } },
			{
				label: 'chip clear button hover',
				pseudo: 'dropdown-tags-chip-hover',
				configs: { StartingSelection: TAGS_SELECTION },
			},
			{ label: 'disabled', configs: { IsDisabled: true } },
			{ label: 'disabled, selected', configs: { IsDisabled: true, StartingSelection: TAGS_SELECTION } },
			{ label: 'not valid (SetValidation)', invalid: true },
			{ label: 'open', open: true },
			{ label: 'open (2 selected)', open: true, configs: { StartingSelection: TAGS_SELECTION } },
		];
		const entries = variants.map((v) => ({ ...v, id: uid('dropdown-tags') }));
		const board = labeledBoard(
			entries.map(({ label, id, open, pseudo }) => ({
				label,
				html: `<div style="width:280px;${open ? 'height:280px;' : ''}"${pseudo ? ` data-pseudo="${pseudo}"` : ''}>${dropdownMarkup(id, 'tags')}</div>`,
			})),
			{ direction: 'row', gap: 24, wrap: true }
		);
		return renderPattern(board.outerHTML, (_root, register) => {
			for (const { id, configs, open, invalid } of entries) {
				initDropdown(id, 'tags', configs ?? {}, register);
				if (invalid) {
					Patterns().DropdownAPI.SetValidation(id, false, 'Select at least one option.');
				}
				if (open) {
					pinDropdownOpen(id);
				}
			}
		});
	},
};
