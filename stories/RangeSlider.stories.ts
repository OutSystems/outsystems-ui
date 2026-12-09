import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, osuiRoot, Patterns, renderPattern, uid, type Register } from './_helpers/osui';
import { labeledBoard, sectionedBoard } from './_helpers/showcase';

/**
 * RangeSlider — noUiSlider provider. `Create(id, configs, mode, 'noUiSlider')`
 * where mode ∈ {'single','interval'}. noUiSlider mounts on
 * `.osui-range-slider__provider`. Requires `window.noUiSlider`.
 */
interface RangeSliderArgs {
	mode: 'single' | 'interval';
	minValue: number;
	maxValue: number;
	step: number;
	showFloatingLabel: boolean;
	showTickMarks: boolean;
}

const meta: Meta<RangeSliderArgs> = {
	title: 'Patterns/Interaction/Range Slider',
	tags: ['!ui-pending', 'ui-reviewed'],
	argTypes: {
		mode: {
			control: 'inline-radio',
			options: ['single', 'interval'],
			description:
				'Story-only: `single` renders the RangeSlider block, `interval` the RangeSliderInterval block.',
		},
		minValue: { control: 'number', name: 'MinValue', description: 'Lower bound of the range.' },
		maxValue: { control: 'number', name: 'MaxValue', description: 'Upper bound of the range.' },
		step: {
			control: 'number',
			name: 'OptionalConfigs.Step',
			description: 'Increment between selectable values.',
		},
		showFloatingLabel: {
			control: 'boolean',
			name: 'OptionalConfigs.ShowFloatingLabel',
			description: 'Shows the current value in a floating label above the handle.',
		},
		showTickMarks: {
			control: 'boolean',
			name: 'OptionalConfigs.ShowTickMarks',
			description: 'Renders tick marks (pips) along the track.',
		},
	},
	args: { mode: 'single', minValue: 0, maxValue: 100, step: 1, showFloatingLabel: true, showTickMarks: false },
};
export default meta;

type Story = StoryObj<RangeSliderArgs>;

function rangeSliderMarkup(id: string, style: string): string {
	return `
		<div ${osuiRoot(id)} class="osui-range-slider" style="${style}">
			<div class="osui-range-slider__provider"></div>
		</div>`;
}

/** Create → Initialize → register Dispose; `configs` merge over the single-mode defaults. */
function initRangeSlider(
	id: string,
	mode: 'single' | 'interval',
	configs: Record<string, unknown>,
	register: Register
): void {
	const P = Patterns();
	P.RangeSliderAPI.Create(
		id,
		cfg({
			MinValue: 0,
			MaxValue: 100,
			Step: 1,
			IsInterval: mode === 'interval',
			ShowFloatingLabel: false,
			ShowTickMarks: false,
			StartingValueFrom: 50,
			StartingValueTo: 0,
			Orientation: 'horizontal',
			Size: '100%',
			...configs,
		}),
		mode,
		'noUiSlider'
	);
	P.RangeSliderAPI.Initialize(id);
	register(() => P.RangeSliderAPI.Dispose?.(id));
}

function renderRangeSlider(args: RangeSliderArgs): HTMLElement {
	const id = uid('range-slider');
	const interval = args.mode === 'interval';
	return renderPattern(rangeSliderMarkup(id, 'max-width:360px;padding:24px 8px;'), (_root, register) =>
		initRangeSlider(
			id,
			args.mode,
			{
				MinValue: args.minValue,
				MaxValue: args.maxValue,
				Step: args.step,
				ShowFloatingLabel: args.showFloatingLabel,
				ShowTickMarks: args.showTickMarks,
				StartingValueFrom: interval ? args.minValue + (args.maxValue - args.minValue) * 0.25 : args.minValue,
				StartingValueTo: interval ? args.minValue + (args.maxValue - args.minValue) * 0.75 : 0,
			},
			register
		)
	);
}

export const Playground: Story = {
	render: renderRangeSlider,
};

/** One single-handle slider for the docs page; `padding` leaves room for the label / pips outside the track. */
function docsRangeSlider(configs: Record<string, unknown>, padding = '24px 8px'): HTMLElement {
	const id = uid('range-slider');
	return renderPattern(rangeSliderMarkup(id, `max-width:360px;padding:${padding};`), (_root, register) =>
		initRangeSlider(id, 'single', configs, register)
	);
}

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'A single handle between MinValue 0 and MaxValue 100, starting at StartingValue 40. Drag the handle or use the arrow keys; OnValueChange fires while dragging.',
			},
		},
	},
	render: () => docsRangeSlider({ StartingValueFrom: 40 }),
};

export const Interval: Story = {
	tags: ['docs-example'],
	name: 'Interval',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'The Range Slider Interval block: two handles pick a from/to pair (StartingValueFrom 25, StartingValueTo 75) and OnValueChange returns IntervalStart and IntervalEnd.',
			},
		},
	},
	args: { mode: 'interval' },
	render: renderRangeSlider,
};

export const FloatingLabel: Story = {
	tags: ['docs-example'],
	name: 'Floating label',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Set OptionalConfigs.ShowFloatingLabel to True to show the current value in a tooltip above the handle while it moves.',
			},
		},
	},
	render: () => docsRangeSlider({ StartingValueFrom: 65, ShowFloatingLabel: true }, '28px 8px 8px'),
};

export const TickMarks: Story = {
	tags: ['docs-example'],
	name: 'Steps and tick marks',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'OptionalConfigs.Step 25 snaps the handle to 0, 25, 50, 75, 100; ShowTickMarks True with TickMarksInterval 25 draws a pip at each snap point.',
			},
		},
	},
	render: () =>
		docsRangeSlider(
			{ StartingValueFrom: 50, Step: 25, ShowTickMarks: true, TickMarksInterval: 25 },
			'24px 8px 48px'
		),
};

/**
 * Step snapping, tick marks and the floating value label, side by side:
 * the bare track, `ShowFloatingLabel: true` (value tooltip above the handle),
 * `ShowTickMarks: true` (pips every `TickMarksInterval` values), and a
 * `Step: 25` track with ticks aligned to the snap points.
 */
function renderStepsAndLabels(): HTMLElement {
	const variants: Array<{ label: string; configs: Record<string, unknown> }> = [
		{ label: 'default (no ticks, no label)', configs: {} },
		{ label: 'ShowFloatingLabel: true', configs: { ShowFloatingLabel: true } },
		{
			label: 'ShowTickMarks: true (interval 25)',
			configs: { ShowTickMarks: true, TickMarksInterval: 25 },
		},
		{
			label: 'Step: 25 + tick marks',
			configs: { Step: 25, ShowTickMarks: true, TickMarksInterval: 25 },
		},
	];
	const entries = variants.map((v) => ({ ...v, id: uid('range-slider') }));
	const board = labeledBoard(
		entries.map(({ label, id }) => ({
			// Top padding for the floating label, bottom padding for the pips —
			// both render outside the track's own box.
			label,
			html: `<div style="width:320px;">${rangeSliderMarkup(id, 'padding:28px 8px 48px;')}</div>`,
		})),
		{ direction: 'row', gap: 24, wrap: true }
	);
	return renderPattern(board.outerHTML, (_root, register) => {
		for (const { id, configs } of entries) {
			initRangeSlider(id, 'single', configs, register);
		}
	});
}

/* ── Spec matrix ────────────────────────────────────────────────────────────── */

// The design frame: a 1–12 scale with end pips, floating value labels, single handle at
// 3 and interval 3–9. `TickMarksInterval: 11` puts pips at the two ends only.
const SPEC = { min: 1, max: 12, from: 3, to: 9, tickInterval: 11 };

const CELLS = [
	{ row: 'Regular', col: 'Default', interval: false, disabled: false },
	{ row: 'Regular', col: 'Disabled', interval: false, disabled: true },
	{ row: 'Interval', col: 'Default', interval: true, disabled: false },
	{ row: 'Interval', col: 'Disabled', interval: true, disabled: true },
] as const;

/**
 * Every mode × state combination from the design frame, as a matrix.
 *
 * Each cell is a real pattern instance — four `Create`/`Initialize` pairs driving
 * noUiSlider — rather than static markup, so tooltips and pips are produced by the
 * provider exactly as they are at runtime.
 */
function renderSpecMatrix(): HTMLElement {
	const ids = CELLS.map(() => uid('range-slider'));
	const template = `
		<style>
			.osui-rs-matrix {
				align-items: center;
				display: grid;
				gap: 24px 40px;
				grid-template-columns: max-content repeat(2, minmax(240px, 1fr));
			}
			.osui-rs-matrix__head { color: var(--color-text-subtle); font-family: monospace; font-size: 0.8125rem; }
			/* Room for the floating label above and the pips below, which both sit
			   outside the track's own box. */
			.osui-rs-cell { padding: 28px 8px 8px; }
		</style>
		<div class="osui-rs-matrix">
			<div></div>
			<div class="osui-rs-matrix__head">Default</div>
			<div class="osui-rs-matrix__head">Disabled</div>
			${['Regular', 'Interval']
				.map(
					(row) => `
				<div class="osui-rs-matrix__head">${row}</div>
				${CELLS.filter((c) => c.row === row)
					.map((c) => {
						const id = ids[CELLS.indexOf(c)];
						return `
						<div class="osui-rs-cell">
							<div ${osuiRoot(id)} class="osui-range-slider">
								<div class="osui-range-slider__provider"></div>
							</div>
						</div>`;
					})
					.join('')}`
				)
				.join('')}
		</div>`;

	return renderPattern(template, (_root, register) => {
		const P = Patterns();
		CELLS.forEach((c, i) => {
			const id = ids[i];
			P.RangeSliderAPI.Create(
				id,
				cfg({
					MinValue: SPEC.min,
					MaxValue: SPEC.max,
					Step: 1,
					IsInterval: c.interval,
					IsDisabled: c.disabled,
					ShowFloatingLabel: true,
					ShowTickMarks: true,
					TickMarksInterval: SPEC.tickInterval,
					StartingValueFrom: SPEC.from,
					StartingValueTo: c.interval ? SPEC.to : 0,
					Orientation: 'horizontal',
					Size: '100%',
				}),
				c.interval ? 'interval' : 'single',
				'noUiSlider'
			);
			P.RangeSliderAPI.Initialize(id);
			register(() => P.RangeSliderAPI.Dispose?.(id));
		});
	});
}

/** A Gallery state cell: one slider and the noUiSlider-generated element it forces into a state. */
interface StateCell {
	label: string;
	mode: 'single' | 'interval';
	configs: Record<string, unknown>;
	/** Classes added to the first handle after init (addon pseudo classes or `noUi-active`). */
	handleClasses?: string[];
	/** Classes added to the provider element after init. */
	providerClasses?: string[];
	style?: string;
}

/**
 * Handle states (hover, dragging, keyboard focus) and the vertical orientation. The handles are
 * generated by noUiSlider at init, after `storybook-addon-pseudo-states` has applied its `pseudo`
 * parameter, so `data-pseudo` hooks cannot reach them: the init adds the addon's own state class
 * (`pseudo-hover`, `pseudo-focus-visible`, `pseudo-focus-within`) instead, and the addon rewrites
 * every `:hover` / `:focus-*` rule to match it. Dragging is noUiSlider's real `noUi-active` class.
 */
function renderHandleStates(): HTMLElement {
	const cells: StateCell[] = [
		{ label: 'handle · hover', mode: 'single', configs: {}, handleClasses: ['pseudo-hover'] },
		{ label: 'handle · dragging (noUi-active)', mode: 'single', configs: {}, handleClasses: ['noUi-active'] },
		{
			label: 'handle · keyboard focus',
			mode: 'single',
			configs: {},
			handleClasses: ['pseudo-focus-visible'],
			providerClasses: ['pseudo-focus-within'],
		},
		{
			label: 'Orientation: vertical · interval',
			mode: 'interval',
			configs: { Orientation: 'vertical', Size: '160px', StartingValueFrom: 25, StartingValueTo: 75 },
			style: 'padding:8px 24px;',
		},
	];
	const entries = cells.map((cell) => ({ ...cell, id: uid('range-slider') }));
	const board = labeledBoard(
		entries.map(({ label, id, style }) => ({
			label,
			html: `<div style="width:320px;">${rangeSliderMarkup(id, style ?? 'padding:24px 8px;')}</div>`,
		})),
		{ direction: 'row', gap: 24, wrap: true }
	);
	return renderPattern(board.outerHTML, (root, register) => {
		for (const { id, mode, configs, handleClasses, providerClasses } of entries) {
			initRangeSlider(id, mode, configs, register);
			root.querySelector(`#${id} .noUi-handle`)?.classList.add(...(handleClasses ?? []));
			root.querySelector(`#${id} .osui-range-slider__provider`)?.classList.add(...(providerClasses ?? []));
		}
	});
}

/**
 * The one story Chromatic photographs for Range Slider (light and dark): the design frame's
 * mode × state matrix (regular and interval, default and disabled, with floating labels and end
 * pips), the step / tick-mark / floating-label variants, and the handle states (hover, dragging,
 * keyboard focus) plus the vertical orientation. Playground and the Docs-page examples above are
 * not snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025). The delay lets
 * noUiSlider settle.
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false, delay: 300 }, controls: { disable: true } },
	render: () => {
		const section = (el: HTMLElement): HTMLElement => {
			const wrap = document.createElement('div');
			wrap.append(el);
			return wrap;
		};
		return sectionedBoard([
			{ title: 'Mode × state', board: section(renderSpecMatrix()) },
			{ title: 'Steps, tick marks and floating label', board: section(renderStepsAndLabels()) },
			{ title: 'Handle states and orientation', board: section(renderHandleStates()) },
		]);
	},
};
