import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, osuiRoot, Patterns, renderPattern, uid, type Register } from './_helpers/osui';
import { labeledBoard, sectionedBoard } from './_helpers/showcase';

/**
 * MonthPicker — Flatpickr provider. `Create(id, configs, 'flatpickr')`.
 * Needs an `input.form-control` and a sibling `.osui-monthpicker-a11y`.
 * Requires `window.flatpickr`.
 */
interface MonthPickerArgs {
	dateFormat: string;
}

const meta: Meta<MonthPickerArgs> = {
	title: 'Patterns/Interaction/Month Picker',
	argTypes: {
		dateFormat: {
			control: 'text',
			name: 'DateFormat',
			description: 'Display format of the selected month (e.g. MM/YYYY).',
		},
	},
	args: { dateFormat: 'MM/YYYY' },
};
export default meta;

type Story = StoryObj<MonthPickerArgs>;

function monthPickerMarkup(id: string): string {
	return `
		<div ${osuiRoot(id)} class="osui-monthpicker" style="max-width:280px;">
			<label for="${id}-input">Pick a month</label>
			<input id="${id}-input" class="form-control" type="text" placeholder="Select a month" />
		</div>
		<div class="osui-monthpicker-a11y"></div>`;
}

type MonthYear = { Month: string; Year: number };

// MonthYear objects use { Month, Year }; empty Month / Year < 1900 means "unset"
const UNSET_MONTH: MonthYear = { Month: '', Year: -1 };

function initMonthPicker(
	id: string,
	dateFormat: string,
	initialMonth: MonthYear,
	register: Register,
	limits: { MinMonth?: MonthYear; MaxMonth?: MonthYear } = {}
): void {
	const P = Patterns();
	P.MonthPickerAPI.Create(
		id,
		cfg({
			DateFormat: dateFormat,
			InitialMonth: initialMonth,
			MaxMonth: limits.MaxMonth ?? UNSET_MONTH,
			MinMonth: limits.MinMonth ?? UNSET_MONTH,
		}),
		'flatpickr'
	);
	P.MonthPickerAPI.Initialize(id);
	register(() => P.MonthPickerAPI.Dispose?.(id));
}

export const Playground: Story = {
	render: (args) => {
		const id = uid('monthpicker');
		return renderPattern(monthPickerMarkup(id), (_root, register) =>
			initMonthPicker(id, args.dateFormat, UNSET_MONTH, register)
		);
	},
};

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'The default MM/YYYY format with no InitialMonth: the input starts empty and opens a year-by-year month grid on focus or click.',
			},
		},
	},
	render: () => {
		const id = uid('monthpicker');
		return renderPattern(monthPickerMarkup(id), (_root, register) =>
			initMonthPicker(id, 'MM/YYYY', UNSET_MONTH, register)
		);
	},
};

export const MonthNameFormat: Story = {
	tags: ['docs-example'],
	name: 'Month name format',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Set DateFormat to MMM YYYY to display the abbreviated month name (Mar 2024) instead of its number. InitialMonth preselects March 2024 so the format is visible on render.',
			},
		},
	},
	render: () => {
		const id = uid('monthpicker');
		return renderPattern(monthPickerMarkup(id), (_root, register) =>
			initMonthPicker(id, 'MMM YYYY', { Month: 'March', Year: 2024 }, register)
		);
	},
};

export const MinMaxMonth: Story = {
	tags: ['docs-example'],
	name: 'Min and max month',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'MinMonth and MaxMonth bound the selectable range — here the 2024 fiscal year. Open the picker: months outside January–December 2024 are disabled and the year arrows stop at the limits.',
			},
		},
	},
	render: () => {
		const id = uid('monthpicker');
		return renderPattern(monthPickerMarkup(id), (_root, register) =>
			initMonthPicker(id, 'MM/YYYY', { Month: 'June', Year: 2024 }, register, {
				MinMonth: { Month: 'January', Year: 2024 },
				MaxMonth: { Month: 'December', Year: 2024 },
			})
		);
	},
};

/**
 * The one story Chromatic photographs for Month Picker (light and dark): the closed field
 * (empty, MM/YYYY, MMM YYYY) and the month grid rendered inline (flatpickr
 * `inline: true` via the `SetProviderConfigs` extensibility API) with a selection, with
 * MinMonth / MaxMonth bounds (disabled months), and with a hovered month. The selection is
 * pinned to 2024 so the snapshot is deterministic. Playground and the Docs-page examples
 * above are not snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * The month hover (`.flatpickr-monthSelect-month:hover`) is forced through
 * `storybook-addon-pseudo-states` on one month of the "hover" grid, since a static canvas
 * cannot hold a pointer.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, delay: 300 },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="monthpicker-hover"] .flatpickr-monthSelect-month:nth-child(6)'],
		},
	},
	render: () => {
		type Variant = {
			label: string;
			dateFormat: string;
			initialMonth: MonthYear;
			limits?: { MinMonth?: MonthYear; MaxMonth?: MonthYear };
			pseudo?: string;
		};
		const MARCH_2024: MonthYear = { Month: 'March', Year: 2024 };
		const closed: Variant[] = [
			{ label: 'empty', dateFormat: 'MM/YYYY', initialMonth: UNSET_MONTH },
			{ label: 'filled, MM/YYYY', dateFormat: 'MM/YYYY', initialMonth: MARCH_2024 },
			{ label: 'filled, MMM YYYY', dateFormat: 'MMM YYYY', initialMonth: MARCH_2024 },
		];
		const open: Variant[] = [
			{ label: 'selected (March 2024)', dateFormat: 'MM/YYYY', initialMonth: MARCH_2024 },
			{
				label: 'min March / max September 2024',
				dateFormat: 'MM/YYYY',
				initialMonth: { Month: 'June', Year: 2024 },
				limits: { MinMonth: MARCH_2024, MaxMonth: { Month: 'September', Year: 2024 } },
			},
			{ label: 'hover (June)', dateFormat: 'MM/YYYY', initialMonth: MARCH_2024, pseudo: 'monthpicker-hover' },
		];
		const closedEntries = closed.map((v) => ({ ...v, id: uid('monthpicker') }));
		const openEntries = open.map((v) => ({ ...v, id: uid('monthpicker') }));
		const cell = (id: string, pseudo = ''): string =>
			`<div style="width:300px;"${pseudo ? ` data-pseudo="${pseudo}"` : ''}>${monthPickerMarkup(id)}</div>`;
		const root = sectionedBoard([
			{
				title: 'Closed',
				board: labeledBoard(
					closedEntries.map(({ label, id }) => ({ label, html: cell(id) })),
					{ direction: 'row', gap: 24, wrap: true }
				),
			},
			{
				title: 'Open (month grid inline)',
				board: labeledBoard(
					openEntries.map(({ label, id, pseudo }) => ({ label, html: cell(id, pseudo) })),
					{ direction: 'row', gap: 24, wrap: true }
				),
			},
		]);
		return renderPattern(root.outerHTML, (_root, register) => {
			for (const { id, dateFormat, initialMonth, limits } of closedEntries)
				initMonthPicker(id, dateFormat, initialMonth, register, limits);
			for (const { id, dateFormat, initialMonth, limits } of openEntries) {
				initMonthPicker(id, dateFormat, initialMonth, register, limits);
				Patterns().MonthPickerAPI.SetProviderConfigs(id, { inline: true });
			}
		});
	},
};
