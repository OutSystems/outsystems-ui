import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, osuiRoot, Patterns, renderPattern, uid, type Register } from './_helpers/osui';
import { labeledBoard, sectionedBoard } from './_helpers/showcase';

/**
 * DatePicker — provider pattern backed by Flatpickr.
 *
 * Runtime contract (Providers/OSUI/Datepicker/Flatpickr/AbstractFlatpickr.ts):
 *  • Root `.osui-datepicker` (located by `name=<id>`) containing an
 *    `input.form-control` — the provider reads it via
 *    `selfElement.querySelector('input.form-control')` and hands it to
 *    `window.flatpickr(input, opts)`.
 *  • API: `DatePickerAPI.Create(id, configs, mode, provider)` where
 *    mode ∈ {'single','range'} and provider === 'flatpickr'.
 *  • VENDOR: requires `window.flatpickr` (+ flatpickr.css) — loaded in
 *    `.storybook/preview-head.html`.
 */

interface DatePickerArgs {
	mode: 'single' | 'range';
	dateFormat: string;
	firstWeekDay: number;
	showTodayButton: boolean;
	showWeekNumbers: boolean;
	timeFormat: 'disabled' | '12' | '24';
}

const meta: Meta<DatePickerArgs> = {
	title: 'Patterns/Interaction/Date Picker',
	argTypes: {
		mode: {
			control: 'inline-radio',
			options: ['single', 'range'],
			description: 'Story-only: `single` renders the DatePicker block, `range` the DatePickerRange block.',
		},
		dateFormat: {
			control: 'text',
			name: 'DateFormat',
			description: 'Display format of the selected date (e.g. DD/MM/YYYY); empty uses the server date format.',
		},
		firstWeekDay: {
			control: { type: 'number', min: 0, max: 6 },
			name: 'OptionalConfigs.FirstWeekDay',
			description: 'First day of the week in the calendar (0 = Sunday … 6 = Saturday).',
		},
		showTodayButton: {
			control: 'boolean',
			name: 'ShowTodayButton',
			description: 'Renders a Today button in the calendar footer.',
		},
		showWeekNumbers: {
			control: 'boolean',
			name: 'OptionalConfigs.ShowWeekNumbers',
			description: 'Shows the week-number column in the calendar.',
		},
		timeFormat: {
			control: 'inline-radio',
			options: ['disabled', '12', '24'],
			name: 'TimeFormat',
			description: 'Time selection appended to the calendar: Disabled (date only), 12 or 24 hour format.',
		},
	},
	args: {
		mode: 'single',
		dateFormat: 'YYYY-MM-DD',
		firstWeekDay: 1,
		showTodayButton: true,
		showWeekNumbers: false,
		timeFormat: 'disabled',
	},
};
export default meta;

type Story = StoryObj<DatePickerArgs>;

function datePickerMarkup(id: string, range: boolean): string {
	return `
		<div ${osuiRoot(id)} class="osui-datepicker" data-uniqueid="${id}" style="max-width: 280px;">
			<input id="${id}-input" class="form-control" type="text" placeholder="${range ? 'Select a date range' : 'Select a date'}" />
		</div>
		<!-- a11y keyboard-instructions container; the provider finds it via
		     TagSelector(selfElement.parentElement, '.osui-datepicker-a11y') -->
		<div class="osui-datepicker-a11y"></div>`;
}

function initDatePicker(
	id: string,
	mode: 'single' | 'range',
	configs: Record<string, unknown>,
	register: Register
): void {
	// The platform calls this once at app start; without it ServerDateFormat is ''
	// and flatpickr cannot parse the Initial*Date strings (defaultDate is dropped).
	window.OutSystems.OSUI.Dates.SetServerDateFormat('1900-10-13');
	const P = Patterns();
	P.DatePickerAPI.Create(
		id,
		cfg({
			DateFormat: 'YYYY-MM-DD',
			FirstWeekDay: 1,
			ShowTodayButton: true,
			ShowWeekNumbers: false,
			TimeFormat: 'disabled',
			...configs,
		}),
		mode,
		'flatpickr'
	);
	P.DatePickerAPI.Initialize(id);
	register(() => P.DatePickerAPI.Dispose?.(id));
}

function renderDatePicker(args: DatePickerArgs): HTMLElement {
	const id = uid('datepicker');
	return renderPattern(datePickerMarkup(id, args.mode === 'range'), (_root, register) =>
		initDatePicker(
			id,
			args.mode,
			{
				DateFormat: args.dateFormat,
				FirstWeekDay: args.firstWeekDay,
				ShowTodayButton: args.showTodayButton,
				ShowWeekNumbers: args.showWeekNumbers,
				TimeFormat: args.timeFormat,
			},
			register
		)
	);
}

export const Playground: Story = {
	render: renderDatePicker,
};

/** One closed picker in `mode`, with `configs` merged over the block defaults. */
function docsDatePicker(mode: 'single' | 'range', configs: Record<string, unknown>): HTMLElement {
	const id = uid('datepicker');
	return renderPattern(datePickerMarkup(id, mode === 'range'), (_root, register) =>
		initDatePicker(id, mode, configs, register)
	);
}

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'A single-date picker with DateFormat set to DD/MM/YYYY. Click or focus the input and press the down arrow to open the calendar; the selected day is written back in that format.',
			},
		},
	},
	render: () => docsDatePicker('single', { DateFormat: 'DD/MM/YYYY', ShowTodayButton: false }),
};

export const Range: Story = {
	tags: ['docs-example'],
	name: 'Date range',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'The Date Picker Range block: two clicks in the same calendar pick a start and an end date, and OnSelected returns SelectedStartDate and SelectedEndDate.',
			},
		},
	},
	args: { mode: 'range' },
	render: renderDatePicker,
};

export const WithTime: Story = {
	tags: ['docs-example'],
	name: 'With time selection',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Set TimeFormat to Time24hFormat (or Time12hFormat) to append an hour and minute spinner to the calendar. DateFormat stays date-only — the runtime adds the time part itself.',
			},
		},
	},
	render: () =>
		docsDatePicker('single', {
			DateFormat: 'DD/MM/YYYY',
			ShowTodayButton: false,
			TimeFormat: '24',
			InitialDate: '2024-03-15 09:30:00',
		}),
};

export const TodayButton: Story = {
	tags: ['docs-example'],
	name: 'Today button',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Set ShowTodayButton to True to add a Today shortcut under the calendar that selects the current day and closes the picker.',
			},
		},
	},
	render: () => docsDatePicker('single', { DateFormat: 'DD/MM/YYYY', ShowTodayButton: true }),
};

/**
 * The one story Chromatic photographs for Date Picker (light and dark): the closed field
 * (empty, filled, range, with time) and the calendar in every configuration, rendered
 * inline in each cell (flatpickr `inline: true`, injected through the
 * `SetProviderConfigs` extensibility API — opening several pickers with open() does not
 * work on one canvas, each open steals focus and closes the previous one). Playground
 * and the Docs-page examples above are not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Dates are pinned to March 2024 through the `Initial*Date` configs so the visible month
 * never drifts. The day hover (`.flatpickr-day:hover`) is forced through
 * `storybook-addon-pseudo-states` on one day of the "day hover" calendar, since a static
 * canvas cannot hold a pointer.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, delay: 300 },
		controls: { disable: true },
		pseudo: { hover: ['[data-pseudo="datepicker-day-hover"] .dayContainer .flatpickr-day:nth-child(16)'] },
	},
	render: () => {
		type Variant = { label: string; mode: 'single' | 'range'; configs: Record<string, unknown>; pseudo?: string };
		const closed: Variant[] = [
			{ label: 'empty', mode: 'single', configs: {} },
			{ label: 'filled', mode: 'single', configs: { InitialDate: '2024-03-15', DateFormat: 'DD/MM/YYYY' } },
			{
				label: 'range, filled',
				mode: 'range',
				configs: { InitialStartDate: '2024-03-08', InitialEndDate: '2024-03-19', DateFormat: 'DD/MM/YYYY' },
			},
			{
				label: 'with time (24h), filled',
				mode: 'single',
				configs: { InitialDate: '2024-03-15 09:30:00', TimeFormat: '24', DateFormat: 'DD/MM/YYYY' },
			},
		];
		const open: Variant[] = [
			{ label: 'single', mode: 'single', configs: { InitialDate: '2024-03-15' } },
			{
				label: 'day hover (12 March)',
				mode: 'single',
				configs: { InitialDate: '2024-03-15' },
				pseudo: 'datepicker-day-hover',
			},
			{
				label: 'range',
				mode: 'range',
				configs: { InitialStartDate: '2024-03-08', InitialEndDate: '2024-03-19' },
			},
			{ label: 'week numbers', mode: 'single', configs: { InitialDate: '2024-03-15', ShowWeekNumbers: true } },
			{
				// DateFormat must stay date-only: the provider appends ' - H:i' /
				// ' - h:i K' itself per TimeFormat (AbstractFlatpickrConfig._checkAltFormat).
				label: 'with time (24h)',
				mode: 'single',
				configs: { InitialDate: '2024-03-15 09:30:00', TimeFormat: '24' },
			},
			{
				label: 'with time (12h)',
				mode: 'single',
				configs: { InitialDate: '2024-03-15 09:30:00', TimeFormat: '12' },
			},
			{
				label: 'no today button',
				mode: 'single',
				configs: { InitialDate: '2024-03-15', ShowTodayButton: false },
			},
			{
				// FirstWeekDay: 0 = Sunday (the default here is 1 = Monday)
				label: 'week starts Sunday',
				mode: 'single',
				configs: { InitialDate: '2024-03-15', FirstWeekDay: 0 },
			},
			{
				// DateFormat only changes the displayed value; InitialDate strings are
				// always parsed with the server date format (YYYY-MM-DD here).
				label: 'format DD/MM/YYYY',
				mode: 'single',
				configs: { InitialDate: '2024-03-15', DateFormat: 'DD/MM/YYYY' },
			},
			{
				label: 'format MM/DD/YYYY',
				mode: 'single',
				configs: { InitialDate: '2024-03-15', DateFormat: 'MM/DD/YYYY' },
			},
		];
		const closedEntries = closed.map((v) => ({ ...v, id: uid('datepicker') }));
		const openEntries = open.map((v) => ({ ...v, id: uid('datepicker') }));
		const cell = (id: string, mode: 'single' | 'range', pseudo = '', width = 340): string =>
			`<div style="width:${width}px;"${pseudo ? ` data-pseudo="${pseudo}"` : ''}>${datePickerMarkup(id, mode === 'range')}</div>`;
		const root = sectionedBoard([
			{
				title: 'Closed',
				board: labeledBoard(
					closedEntries.map(({ label, id, mode }) => ({ label, html: cell(id, mode, '', 280) })),
					{ direction: 'row', gap: 24, wrap: true }
				),
			},
			{
				title: 'Open (calendar inline)',
				board: labeledBoard(
					openEntries.map(({ label, id, mode, pseudo }) => ({ label, html: cell(id, mode, pseudo) })),
					// zoom 0.5: ten open calendars are a lot of surface — show the whole
					// grid at half size so it fits the canvas (and the snapshot).
					{ direction: 'row', gap: 24, wrap: true, zoom: 0.5 }
				),
			},
		]);
		return renderPattern(root.outerHTML, (_root, register) => {
			const P = Patterns();
			for (const { id, mode, configs } of closedEntries) initDatePicker(id, mode, configs, register);
			for (const { id, mode, configs } of openEntries) {
				initDatePicker(id, mode, configs, register);
				P.DatePickerAPI.SetProviderConfigs(id, { inline: true });
			}
		});
	},
};
