import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, dataPseudo, osuiRoot, Patterns, renderPattern, uid } from './_helpers/osui';

/**
 * Tabs — parent with TabsHeaderItem + TabsContentItem children.
 * Header items live in `.osui-tabs__header` (a tablist wrapper + an
 * `.osui-tabs__header__indicator`); content items in `.osui-tabs__content`.
 * Each header/content item is itself a pattern (own id/name/data-block) and
 * carries `data-tab="<index>"`.
 */

interface TabsArgs {
	startingTab: number;
	justifyHeaders: boolean;
	orientation: 'horizontal' | 'vertical';
	verticalPosition: 'left' | 'right';
	disabledTab: number;
}

/** Index of the header item disabled by default — exercises `[disabled]` styling. */
const DEFAULT_DISABLED_TAB = 3;

const TABS = [
	['Overview', 'The Tabs pattern switches between sibling content panes.'],
	['Details', 'Each header item maps to a content item by <code>data-tab</code> index.'],
	['Activity', 'Set the starting tab and orientation via the controls.'],
	['Settings', 'Header items wrap or scroll when there are more than fit the row.'],
	['Members', 'Each pane is a separate <code>osui-tabs__content-item</code>.'],
	['Billing', 'The active indicator animates between the selected headers.'],
];

const meta: Meta<TabsArgs> = {
	title: 'Patterns/Navigation/Tabs',
	tags: ['!ui-pending', 'ui-reviewed'],
	argTypes: {
		startingTab: {
			control: { type: 'number', min: 0, max: 5 },
			name: 'StartingTab',
			description: 'Zero-based index of the tab active when built.',
		},
		justifyHeaders: {
			control: 'boolean',
			name: 'OptionalConfigs.JustifyHeaders',
			description: 'Stretches the header items to fill the available width.',
		},
		orientation: {
			control: 'inline-radio',
			options: ['horizontal', 'vertical'],
			name: 'TabsOrientation',
			description: 'Horizontal (headers above the content) or Vertical (headers beside it).',
		},
		verticalPosition: {
			control: 'inline-radio',
			options: ['left', 'right'],
			name: 'TabsVerticalPosition',
			description: 'Side of the content where vertical headers sit.',
		},
		disabledTab: {
			control: { type: 'number', min: -1, max: 5 },
			name: 'DisabledTab (story-only, -1 = none)',
			description: 'Story-only: index of the TabsHeaderItem rendered disabled; -1 disables none.',
		},
	},
	args: {
		startingTab: 0,
		justifyHeaders: false,
		orientation: 'horizontal',
		verticalPosition: 'left',
		disabledTab: DEFAULT_DISABLED_TAB,
	},
};
export default meta;

type Story = StoryObj<TabsArgs>;

export const Playground: Story = {
	render: (args) => {
		const tabsId = uid('tabs');
		const headerIds = TABS.map(() => uid('tabs-header'));
		const contentIds = TABS.map(() => uid('tabs-content'));

		// Real OUI structure: each header/content item is its own pattern wrapped in a
		// [data-block] div; the items sit in a `.display-contents` placeholder so the
		// buttons participate directly in the header's flex row (a plain block wrapper
		// breaks the layout). Header items are <button>, content items are <article>.
		const headers = TABS.map(
			(t, i) =>
				`<div id="${headerIds[i]}" data-block="osui"><button name="${headerIds[i]}" class="osui-tabs__header-item" data-tab="${i}" role="tab" type="button">${t[0]}</button></div>`
		).join('');
		const contents = TABS.map(
			(t, i) =>
				`<div id="${contentIds[i]}" data-block="osui"><article name="${contentIds[i]}" class="osui-tabs__content-item" data-tab="${i}"><div style="padding:16px;">${t[1]}</div></article></div>`
		).join('');

		const template = `
			<section ${osuiRoot(tabsId)} class="osui-tabs">
				<header class="osui-tabs__header">
					<div class="display-contents placeholder-empty">${headers}</div>
					<div class="osui-tabs__header__indicator"></div>
				</header>
				<section class="osui-tabs__content">
					<div class="display-contents placeholder-empty">${contents}</div>
				</section>
			</section>`;

		return renderPattern(template, (_root, register) => {
			const P = Patterns();
			P.TabsAPI.Create(
				tabsId,
				cfg({
					StartingTab: args.startingTab,
					JustifyHeaders: args.justifyHeaders,
					TabsOrientation: args.orientation,
					TabsVerticalPosition: args.verticalPosition,
					Height: 'auto',
				})
			);
			headerIds.forEach((id) => P.TabsHeaderItemAPI.Create(id, cfg()));
			contentIds.forEach((id) => P.TabsContentItemAPI.Create(id, cfg()));
			P.TabsAPI.Initialize(tabsId);
			headerIds.forEach((id) => P.TabsHeaderItemAPI.Initialize(id));
			contentIds.forEach((id) => P.TabsContentItemAPI.Initialize(id));

			// Disabled header item — `DisableTabItem` sets the `disabled` attribute the
			// pattern styles against, and drops the item out of keyboard navigation.
			// Must run after Initialize so the child is already registered on the parent.
			if (args.disabledTab >= 0 && args.disabledTab < headerIds.length) {
				P.TabsHeaderItemAPI.DisableTabItem(headerIds[args.disabledTab]);
			}
			register(() => {
				headerIds.forEach((id) => P.TabsHeaderItemAPI.Dispose?.(id));
				contentIds.forEach((id) => P.TabsContentItemAPI.Dispose?.(id));
				P.TabsAPI.Dispose?.(tabsId);
			});
		});
	},
};

// ─── Docs examples ───────────────────────────────────────────────────────────

const PRODUCT_TABS: Array<[string, string]> = [
	[
		'Overview',
		'<p style="margin:0 0 8px;"><strong>Trail running shoes</strong> — lightweight, breathable upper with a rock plate for technical terrain.</p><p style="margin:0;">Available in sizes 36–47. Free returns within 30 days.</p>',
	],
	[
		'Specifications',
		'<ul style="margin:0;padding-left:20px;"><li>Weight: 265 g (size 42)</li><li>Drop: 6 mm</li><li>Lug depth: 4 mm</li><li>Upper: recycled mesh, 60% post-consumer content</li></ul>',
	],
	[
		'Reviews',
		'<p style="margin:0 0 8px;"><strong>4.6 / 5</strong> from 128 reviews.</p><p style="margin:0;">“Grippy on wet rock and still comfortable after 30 km.” — Marta P.</p>',
	],
];

interface TabsDocOptions {
	startingTab?: number;
	justifyHeaders?: boolean;
	orientation?: 'horizontal' | 'vertical';
	verticalPosition?: 'left' | 'right';
}

/**
 * Docs example: one Tabs instance with product-page content, initialised exactly
 * like `Playground` (parent Create → children Create → parent Initialize → children
 * Initialize) and disposed children-first.
 */
function renderTabsDoc(tabs: Array<[string, string]>, options: TabsDocOptions = {}): HTMLElement {
	const tabsId = uid('tabs');
	const headerIds = tabs.map(() => uid('tabs-header'));
	const contentIds = tabs.map(() => uid('tabs-content'));
	const headers = tabs
		.map(
			(t, i) =>
				`<div id="${headerIds[i]}" data-block="osui"><button name="${headerIds[i]}" class="osui-tabs__header-item" data-tab="${i}" role="tab" type="button">${t[0]}</button></div>`
		)
		.join('');
	const contents = tabs
		.map(
			(t, i) =>
				`<div id="${contentIds[i]}" data-block="osui"><article name="${contentIds[i]}" class="osui-tabs__content-item" data-tab="${i}"><div style="padding:16px;">${t[1]}</div></article></div>`
		)
		.join('');
	const template = `
		<section ${osuiRoot(tabsId)} class="osui-tabs" style="max-width:640px;">
			<header class="osui-tabs__header">
				<div class="display-contents placeholder-empty">${headers}</div>
				<div class="osui-tabs__header__indicator"></div>
			</header>
			<section class="osui-tabs__content">
				<div class="display-contents placeholder-empty">${contents}</div>
			</section>
		</section>`;

	return renderPattern(template, (_root, register) => {
		const P = Patterns();
		P.TabsAPI.Create(
			tabsId,
			cfg({
				StartingTab: options.startingTab ?? 0,
				JustifyHeaders: options.justifyHeaders ?? false,
				TabsOrientation: options.orientation ?? 'horizontal',
				TabsVerticalPosition: options.verticalPosition ?? 'left',
				Height: 'auto',
			})
		);
		headerIds.forEach((id) => P.TabsHeaderItemAPI.Create(id, cfg()));
		contentIds.forEach((id) => P.TabsContentItemAPI.Create(id, cfg()));
		P.TabsAPI.Initialize(tabsId);
		headerIds.forEach((id) => P.TabsHeaderItemAPI.Initialize(id));
		contentIds.forEach((id) => P.TabsContentItemAPI.Initialize(id));
		register(() => {
			headerIds.forEach((id) => P.TabsHeaderItemAPI.Dispose?.(id));
			contentIds.forEach((id) => P.TabsContentItemAPI.Dispose?.(id));
			P.TabsAPI.Dispose?.(tabsId);
		});
	});
}

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Default Tabs: horizontal headers above the content, first tab active (`StartingTab` = 0), content height adjusting to the active pane (`Height` = auto).',
			},
		},
	},
	render: () => renderTabsDoc(PRODUCT_TABS),
};

export const StartingTab: Story = {
	tags: ['docs-example'],
	name: 'Starting tab',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '`StartingTab` = 1 builds the Tabs with the second header (Specifications) selected. The index is zero-based and is fixed at build time — use `SetActiveTab` to switch later.',
			},
		},
	},
	render: () => renderTabsDoc(PRODUCT_TABS, { startingTab: 1 }),
};

const labelStyle = 'color:var(--color-text-subtle);font-family:monospace;font-size:0.8125rem;margin-bottom:8px;';

interface TabsCell {
	labels: string[];
	bodies: string[];
	startingTab?: number;
	justifyHeaders?: boolean;
	orientation?: 'horizontal' | 'vertical';
	verticalPosition?: 'left' | 'right';
	disabledTab?: number;
	hoverTab?: number;
	focusTab?: number;
	width?: string;
}

function tabsMarkup(tabsId: string, headerIds: string[], contentIds: string[], cell: TabsCell): string {
	const headers = cell.labels
		.map((label, i) => {
			let hook = '';
			if (cell.hoverTab === i) hook = 'tabs-hover';
			else if (cell.focusTab === i) hook = 'tabs-focus';
			const pseudo = dataPseudo(hook);
			return `<div id="${headerIds[i]}" data-block="osui"><button name="${headerIds[i]}" class="osui-tabs__header-item" data-tab="${i}" role="tab" type="button"${pseudo}>${label}</button></div>`;
		})
		.join('');
	const contents = cell.bodies
		.map(
			(body, i) =>
				`<div id="${contentIds[i]}" data-block="osui"><article name="${contentIds[i]}" class="osui-tabs__content-item" data-tab="${i}"><div style="padding:16px;">${body}</div></article></div>`
		)
		.join('');
	const width = cell.width ? ` style="width:${cell.width};"` : '';
	return `
		<section ${osuiRoot(tabsId)} class="osui-tabs"${width}>
			<header class="osui-tabs__header">
				<div class="display-contents placeholder-empty">${headers}</div>
				<div class="osui-tabs__header__indicator"></div>
			</header>
			<section class="osui-tabs__content">
				<div class="display-contents placeholder-empty">${contents}</div>
			</section>
		</section>`;
}

function initTabs(
	tabsId: string,
	headerIds: string[],
	contentIds: string[],
	cell: TabsCell,
	register: (dispose: () => void) => void
): void {
	const P = Patterns();
	P.TabsAPI.Create(
		tabsId,
		cfg({
			StartingTab: cell.startingTab ?? 0,
			JustifyHeaders: cell.justifyHeaders ?? false,
			TabsOrientation: cell.orientation ?? 'horizontal',
			TabsVerticalPosition: cell.verticalPosition ?? 'left',
			Height: 'auto',
		})
	);
	headerIds.forEach((id) => P.TabsHeaderItemAPI.Create(id, cfg()));
	contentIds.forEach((id) => P.TabsContentItemAPI.Create(id, cfg()));
	// Children register during their own build. The parent picks StartingTab in that
	// same build, so the children have to be initialized first or the index falls back to 0.
	headerIds.forEach((id) => P.TabsHeaderItemAPI.Initialize(id));
	contentIds.forEach((id) => P.TabsContentItemAPI.Initialize(id));
	P.TabsAPI.Initialize(tabsId);
	// Justify and vertical position are deferred with a timeout. Set them now so the
	// gallery does not paint the unset values.
	P.TabsAPI.ChangeProperty(tabsId, 'JustifyHeaders', cell.justifyHeaders ?? false);
	P.TabsAPI.ChangeProperty(tabsId, 'TabsVerticalPosition', cell.verticalPosition ?? 'left');
	P.TabsHeaderItemAPI.UpdateOnRender(headerIds[cell.startingTab ?? 0]);
	if (cell.disabledTab !== undefined && cell.disabledTab >= 0 && cell.disabledTab < headerIds.length) {
		P.TabsHeaderItemAPI.DisableTabItem(headerIds[cell.disabledTab]);
	}
	register(() => {
		headerIds.forEach((id) => P.TabsHeaderItemAPI.Dispose?.(id));
		contentIds.forEach((id) => P.TabsContentItemAPI.Dispose?.(id));
		P.TabsAPI.Dispose?.(tabsId);
	});
}

function renderGallery(entries: Array<{ label: string; cell: TabsCell }>) {
	const instances = entries.map((entry) => ({
		...entry,
		tabsId: uid('tabs'),
		headerIds: entry.cell.labels.map(() => uid('tabs-header')),
		contentIds: entry.cell.labels.map(() => uid('tabs-content')),
	}));
	const board = document.createElement('div');
	board.style.cssText = 'align-items:flex-start;display:flex;flex-direction:column;gap:32px;';
	for (const instance of instances) {
		const item = document.createElement('div');
		const label = document.createElement('div');
		label.textContent = instance.label;
		label.style.cssText = labelStyle;
		item.append(label);
		item.insertAdjacentHTML(
			'beforeend',
			tabsMarkup(instance.tabsId, instance.headerIds, instance.contentIds, instance.cell)
		);
		board.append(item);
	}
	return renderPattern(board.outerHTML, (_root, register) => {
		for (const instance of instances) {
			initTabs(instance.tabsId, instance.headerIds, instance.contentIds, instance.cell, register);
		}
	});
}

const SAMPLE = {
	labels: ['Overview', 'Details', 'Activity'],
	bodies: ['Overview pane.', 'Details pane.', 'Activity pane.'],
	width: '520px',
};

/** Headers above the content, then beside it. */
export const Orientation: Story = {
	tags: ['docs-example'],
	name: 'Orientation',
	parameters: {
		layout: 'padded',
		controls: { disable: true },
		docs: {
			description: {
				story: '`TabsOrientation` = Horizontal places the headers above the content; Vertical stacks them beside it, on the side chosen by `TabsVerticalPosition`.',
			},
		},
	},
	render: () =>
		renderGallery([
			{ label: 'Horizontal', cell: { ...SAMPLE, orientation: 'horizontal' } },
			{ label: 'Vertical', cell: { ...SAMPLE, orientation: 'vertical', verticalPosition: 'left' } },
		]),
};

/** Headers packed to the start, then stretched to fill the row. */
export const JustifyHeaders: Story = {
	tags: ['docs-example'],
	name: 'Justify headers',
	parameters: {
		layout: 'padded',
		controls: { disable: true },
		docs: {
			description: {
				story: '`OptionalConfigs.JustifyHeaders` = True distributes the header items evenly across the available width instead of packing them to the start.',
			},
		},
	},
	render: () =>
		renderGallery([
			{ label: 'Off', cell: { ...SAMPLE, justifyHeaders: false } },
			{ label: 'Justified', cell: { ...SAMPLE, justifyHeaders: true } },
		]),
};

/**
 * The one story Chromatic photographs for Tabs (light and dark): every variant,
 * state and pseudo-state on one canvas, so a regression anywhere in the pattern
 * shows up as a diff here. Playground and the Docs-page examples above are not
 * snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Hover and keyboard focus are forced through `storybook-addon-pseudo-states`
 * (`data-pseudo` hooks): a static canvas cannot hold a pointer, and the focus ring
 * only shows on `:focus-visible:focus-within`, so both are forced on the same
 * header item.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="tabs-hover"]'],
			focusVisible: ['[data-pseudo="tabs-focus"]'],
			focusWithin: ['[data-pseudo="tabs-focus"]'],
		},
	},
	render: () =>
		renderGallery([
			{
				label: 'Horizontal · header states: default, hover, active, focus, disabled',
				cell: {
					labels: ['Default', 'Hover', 'Active', 'Focus', 'Disabled'],
					bodies: ['Resting tab.', 'Hovered tab.', 'Selected tab.', 'Focused tab.', 'Disabled tab.'],
					startingTab: 2,
					hoverTab: 1,
					focusTab: 3,
					disabledTab: 4,
					width: '520px',
				},
			},
			{ label: 'Horizontal · justified headers', cell: { ...SAMPLE, justifyHeaders: true } },
			{ label: 'Vertical · left', cell: { ...SAMPLE, orientation: 'vertical', verticalPosition: 'left' } },
			{ label: 'Vertical · right', cell: { ...SAMPLE, orientation: 'vertical', verticalPosition: 'right' } },
		]),
};
