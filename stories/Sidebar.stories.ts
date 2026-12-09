import type { Meta, StoryObj } from '@storybook/html-vite';
import { cfg, osuiRoot, Patterns, renderPattern, uid } from './_helpers/osui';

/**
 * Sidebar — off-canvas overlay pattern.
 *
 * Runtime contract (OSFramework/.../Pattern/Sidebar/Sidebar.ts):
 *  • Root `<aside class="osui-sidebar">` located by `name=<id>`; the code also
 *    reads a `widgetId` via `getElementById`, so we set id == name == <id>.
 *  • Mandatory child `.osui-sidebar__content`; optional `.osui-sidebar__header`.
 *  • An ancestor needs `.active-screen` (+ a device class) for the open
 *    transition to apply — provided by the global decorator on <body>.
 *  • API: `SidebarAPI.Create(id, configs)` + `Initialize(id)`; drive it with
 *    `SidebarAPI.Open(id)` / `SidebarAPI.Close(id)`.
 *  • The aside is `position: fixed`, so it slides in over the whole preview.
 */

interface SidebarArgs {
	direction: 'left' | 'right';
	width: string;
	hasOverlay: boolean;
	startsOpen: boolean;
}

const meta: Meta<SidebarArgs> = {
	title: 'Patterns/Navigation/Sidebar',
	argTypes: {
		direction: {
			control: 'inline-radio',
			options: ['left', 'right'],
			name: 'Direction',
			description: 'Side of the screen the sidebar opens from.',
		},
		width: {
			control: 'text',
			name: 'Width',
			description: 'Width of the sidebar (CSS length); 500px by default.',
		},
		hasOverlay: {
			control: 'boolean',
			name: 'HasOverlay',
			description:
				'Dims the page behind the sidebar with an overlay while it is open (and closes on click outside).',
		},
		startsOpen: {
			control: 'boolean',
			name: 'StartsOpen',
			description: 'Renders the sidebar open when it is built.',
		},
	},
	args: { direction: 'left', width: '320px', hasOverlay: true, startsOpen: false },
};
export default meta;

type Story = StoryObj<SidebarArgs>;

export const Playground: Story = {
	render: (args) => {
		const id = uid('sidebar');
		const template = `
			<div style="min-height: 360px;">
				<button class="btn btn-primary" data-open type="button" style="cursor:pointer;">Open sidebar</button>
				<p style="margin-top: 12px; color: var(--color-text-subtle);">
					The sidebar is <code>position: fixed</code>; it slides in over the preview from the ${args.direction}.
				</p>

				<aside ${osuiRoot(id)} class="osui-sidebar" role="complementary" aria-haspopup="true" tabindex="-1" aria-hidden="true">
					<div class="osui-sidebar__header" style="padding: 16px;">
						<strong>Navigation</strong>
						<button class="btn" data-close type="button" style="float:right;cursor:pointer;">✕</button>
					</div>
					<div class="osui-sidebar__content" style="padding: 16px;">
						<ul style="list-style:none;padding:0;margin:0;line-height:2;">
							<li><a href="#dashboard">Dashboard</a></li>
							<li><a href="#projects">Projects</a></li>
							<li><a href="#settings">Settings</a></li>
						</ul>
					</div>
				</aside>
			</div>`;

		return renderPattern(template, (root, register) => {
			const P = Patterns();
			P.SidebarAPI.Create(
				id,
				cfg({
					Direction: args.direction,
					Width: args.width,
					HasOverlay: args.hasOverlay,
					StartsOpen: args.startsOpen,
				})
			);
			P.SidebarAPI.Initialize(id);

			root.querySelector('[data-open]')?.addEventListener('click', () => P.SidebarAPI.Open(id));
			root.querySelector('[data-close]')?.addEventListener('click', () => P.SidebarAPI.Close(id));

			register(() => P.SidebarAPI.Dispose?.(id));
		});
	},
};

// ─── Docs examples ───────────────────────────────────────────────────────────

interface SidebarDocOptions {
	direction: 'left' | 'right';
	hasOverlay: boolean;
	width: string;
	trigger: string;
	heading: string;
	content: string;
}

const ORDER_DETAILS = `
	<dl style="display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0;">
		<dt>Status</dt><dd style="margin:0;">Shipped</dd>
		<dt>Carrier</dt><dd style="margin:0;">DHL Express · tracking 4821 0093 17</dd>
		<dt>Items</dt><dd style="margin:0;">2 × Trail running shoes, 1 × Hydration vest</dd>
		<dt>Total</dt><dd style="margin:0;">€ 214,90</dd>
	</dl>`;

const FILTER_FORM = `
	<fieldset style="border:0;padding:0;margin:0 0 16px;">
		<legend style="font-weight:600;margin-bottom:8px;">Category</legend>
		<label style="display:block;"><input type="checkbox" checked /> Footwear</label>
		<label style="display:block;"><input type="checkbox" /> Apparel</label>
		<label style="display:block;"><input type="checkbox" /> Accessories</label>
	</fieldset>
	<fieldset style="border:0;padding:0;margin:0 0 16px;">
		<legend style="font-weight:600;margin-bottom:8px;">Availability</legend>
		<label style="display:block;"><input type="radio" name="stock" checked /> In stock</label>
		<label style="display:block;"><input type="radio" name="stock" /> Include back-orders</label>
	</fieldset>
	<button class="btn btn-primary" type="button">Apply filters</button>`;

const NAV_LINKS = `
	<ul style="list-style:none;padding:0;margin:0;line-height:2.25;">
		<li><a href="#dashboard">Dashboard</a></li>
		<li><a href="#orders">Orders</a></li>
		<li><a href="#customers">Customers</a></li>
		<li><a href="#reports">Reports</a></li>
		<li><a href="#settings">Settings</a></li>
	</ul>`;

/**
 * Docs example: one trigger button + one closed sidebar, initialised exactly like
 * `Playground`. The aside is `position: fixed`, so it slides in over the whole
 * docs page when opened and is dismissed with the close button, Esc, or (with
 * `HasOverlay`) a click on the backdrop.
 */
function renderSidebarDoc(options: SidebarDocOptions): HTMLElement {
	const id = uid('sidebar');
	// The docs canvas contains the fixed aside (Storybook's zoom wrapper is a containing
	// block), so the box must be tall enough to show the open panel and its content.
	const template = `
		<div style="min-height: 480px;">
			<button class="btn btn-primary" data-open type="button">${options.trigger}</button>
			<aside ${osuiRoot(id)} class="osui-sidebar" role="complementary" aria-haspopup="true" tabindex="-1" aria-hidden="true">
				<div class="osui-sidebar__header" style="display:flex;align-items:center;justify-content:space-between;">
					<strong>${options.heading}</strong>
					<button class="btn" data-close type="button" aria-label="Close sidebar">✕</button>
				</div>
				<div class="osui-sidebar__content">${options.content}</div>
			</aside>
		</div>`;

	return renderPattern(template, (root, register) => {
		const P = Patterns();
		P.SidebarAPI.Create(
			id,
			cfg({
				Direction: options.direction,
				Width: options.width,
				HasOverlay: options.hasOverlay,
				StartsOpen: false,
			})
		);
		P.SidebarAPI.Initialize(id);

		root.querySelector('[data-open]')?.addEventListener('click', () => P.SidebarAPI.Open(id));
		root.querySelector('[data-close]')?.addEventListener('click', () => P.SidebarAPI.Close(id));

		register(() => P.SidebarAPI.Dispose?.(id));
	});
}

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Default Sidebar: closed until `SidebarAPI.Open` runs, sliding in from the right (`Direction` = Right) without a backdrop. Close it with the header button or Esc.',
			},
		},
	},
	render: () =>
		renderSidebarDoc({
			direction: 'right',
			hasOverlay: false,
			width: '360px',
			trigger: 'View order #10482',
			heading: 'Order #10482',
			content: ORDER_DETAILS,
		}),
};

export const WithOverlay: Story = {
	tags: ['docs-example'],
	name: 'With overlay',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '`HasOverlay` = True dims the page behind the panel; clicking the backdrop closes the Sidebar.',
			},
		},
	},
	render: () =>
		renderSidebarDoc({
			direction: 'right',
			hasOverlay: true,
			width: '360px',
			trigger: 'Filter products',
			heading: 'Filters',
			content: FILTER_FORM,
		}),
};

export const DirectionLeft: Story = {
	tags: ['docs-example'],
	name: 'Direction left',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '`Direction` = Left anchors the panel to the start edge of the screen — the usual choice for a navigation drawer.',
			},
		},
	},
	render: () =>
		renderSidebarDoc({
			direction: 'left',
			hasOverlay: true,
			width: '280px',
			trigger: 'Open navigation',
			heading: 'Navigation',
			content: NAV_LINKS,
		}),
};

// ─── Gallery ─────────────────────────────────────────────────────────────────

interface SidebarCell {
	label: string;
	direction: 'left' | 'right';
	hasOverlay: boolean;
	focus?: boolean;
}

/**
 * One open sidebar inside its own frame. The frame's `transform` makes it the containing
 * block of the `position: fixed` aside and of its `::before` backdrop, so several open
 * sidebars can sit side by side on one canvas; `overflow: hidden` clips the 200vw backdrop.
 */
function sidebarCell(id: string, cell: SidebarCell): string {
	const pseudo = cell.focus ? ' data-pseudo="sidebar-focus"' : '';
	return `
		<figure style="margin:0;">
			<figcaption style="font: 12px/1.4 monospace; margin-bottom: 8px;">${cell.label}</figcaption>
			<div style="position:relative;transform:translateZ(0);overflow:hidden;width:560px;height:320px;border:1px solid var(--color-neutral-4, #d9dbe0);background:var(--color-background-body, #fff);">
				<p style="margin:16px;">Page content behind the sidebar.</p>
				<aside ${osuiRoot(id)} class="osui-sidebar"${pseudo} role="complementary" aria-haspopup="true" tabindex="-1" aria-hidden="true">
					<div class="osui-sidebar__header" style="padding: 16px;"><strong>Navigation</strong></div>
					<div class="osui-sidebar__content" style="padding: 16px;">${NAV_LINKS}</div>
				</aside>
			</div>
		</figure>`;
}

/**
 * The one story Chromatic photographs for Sidebar (light and dark): the open panel from
 * the right and from the left, with and without the backdrop, and the keyboard focus
 * ring of an open panel. Playground and the Docs-page examples above are not
 * snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Each sidebar is built with `StartsOpen` inside a transformed frame, which contains
 * the fixed aside and its backdrop so the open states tile. The focus ring shows only
 * on `.osui-sidebar--is-open:focus-visible`, forced through
 * `storybook-addon-pseudo-states` (`data-pseudo` hook). The open-state slide-in is a
 * transition, so the snapshot waits it out.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false, delay: 500 },
		controls: { disable: true },
		pseudo: { focusVisible: ['[data-pseudo="sidebar-focus"]'] },
	},
	render: () => {
		const cells: SidebarCell[] = [
			{ label: 'Open · direction right · with overlay', direction: 'right', hasOverlay: true },
			{ label: 'Open · direction left · with overlay', direction: 'left', hasOverlay: true },
			{ label: 'Open · direction left · no overlay', direction: 'left', hasOverlay: false },
			{ label: 'Open · keyboard focus (no overlay)', direction: 'right', hasOverlay: false, focus: true },
		];
		const ids = cells.map(() => uid('sidebar'));
		const template = `<div style="display:grid;grid-template-columns:repeat(2, max-content);gap:24px;">${cells
			.map((cell, i) => sidebarCell(ids[i], cell))
			.join('')}</div>`;

		return renderPattern(template, (_root, register) => {
			const P = Patterns();
			cells.forEach((cell, i) => {
				P.SidebarAPI.Create(
					ids[i],
					cfg({ Direction: cell.direction, Width: '280px', HasOverlay: cell.hasOverlay, StartsOpen: true })
				);
				P.SidebarAPI.Initialize(ids[i]);
			});
			register(() => ids.forEach((id) => P.SidebarAPI.Dispose?.(id)));
		});
	},
};
