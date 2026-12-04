import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic, uid } from './_helpers/osui';
import { cls, extendedClassArgType } from './_helpers/lowcode';
import { labeledBoard } from './_helpers/showcase';
import { phoneFrame, phoneList, PHONE_WIDTH } from './_helpers/phone';

/**
 * Floating Actions (parent) + Floating Actions Item (children).
 *
 * CSS-only in this library: the TS behavior (FloatingActionsAPI /
 * FloatingActionsItemAPI) was removed from the bundle in v2.12.0 (09b65010c) —
 * the ODC block drives the classes from low-code. The styling contract lives in
 * src/scss/04-patterns/03-interaction/_floating-actions.scss:
 *
 *   .floating-actions-wrapper          fixed bottom-right container
 *     .floating-items                  column of items (aria-hidden when closed)
 *       .floating-actions-item         one action, style="--delay: N" staggers the
 *                                      open animation (bottom item = 1, counting up)
 *         .floating-actions-item-button  the small round button
 *     .floating-button                 the main FAB (rotates 135° when open)
 *   .floating-overlay                  backdrop sibling — `.desktop` hides it, so it
 *                                      only shows under the tablet/phone body classes
 *
 *   Open state = `.is--open` on BOTH the wrapper and the overlay.
 *
 * The story wires the old runtime's behavior (toggle on click / hover, Esc and
 * overlay close) inline, mirroring the block's IsExpanded / IsHover parameters.
 * Every example renders in a phone-sized app screen (`_helpers/phone.ts`): the
 * frame is the containing block that anchors the fixed stack and overlay, and
 * it restores the overlay that the desktop body class hides.
 */

interface FloatingActionsArgs {
	isExpanded: boolean;
	isHover: boolean;
	extendedClass: string;
}

/** The phone screen of the Playground and the docs examples, cropped below the 700px default. */
const DEFAULT_FRAME = { width: PHONE_WIDTH, height: 560 };

const ACTIONS: Array<[label: string, icon: string]> = [
	['New message', 'ph-envelope'],
	['Add contact', 'ph-user-plus'],
	['Schedule', 'ph-calendar-plus'],
];

function itemMarkup(label: string, icon: string, delay: number, pseudoAttr = ''): string {
	return `
		<div class="floating-actions-item" style="--delay: ${delay}">
			<span >${label}</span>
			<div class="floating-actions-item-button"${pseudoAttr} role="button" tabindex="0" aria-label="${label}">
				<i class="icon ph ${icon}"></i>
			</div>
		</div>`;
}

const meta: Meta<FloatingActionsArgs> = {
	title: 'Patterns/Interaction/Floating Actions',
	tags: ['!ui-pending', 'ui-reviewed'],
	argTypes: {
		isExpanded: {
			name: 'IsExpanded',
			control: 'boolean',
			description: 'When true, the floating actions start expanded.',
		},
		isHover: {
			name: 'IsHover',
			control: 'boolean',
			description: 'When true, the actions open on hover instead of click.',
		},
		extendedClass: extendedClassArgType,
	},
	args: { isExpanded: false, isHover: false, extendedClass: '' },
};
export default meta;

type Story = StoryObj<FloatingActionsArgs>;

/** The screen under the stack — a contacts list. */
const CONTACT_ROWS: Array<[title: string, meta: string]> = [
	['Ana Martins', 'Product design'],
	['Bruno Costa', 'Engineering'],
	['Carla Nunes', 'Customer success'],
	['Diogo Reis', 'Sales'],
	['Eva Lopes', 'Finance'],
];

/** A pseudo-state forced on the main FAB (`fab-*`) or on the first item button (`item-*`). */
type FloatingActionsPseudo = 'fab-hover' | 'fab-active' | 'fab-focus' | 'item-hover' | 'item-active';

/**
 * The phone screen with the FAB stack over it, open or closed.
 * `pseudo` marks the main FAB or the first item button with a `data-pseudo`
 * attribute, which the Gallery `pseudo` parameter forces into `:hover`, `:active`
 * or `:focus-visible` (storybook-addon-pseudo-states). `withOverlay` also opens the
 * backdrop sibling, as the block does with `.is--open` on both elements.
 */
function floatingActionsMarkup(
	isExpanded: boolean,
	extendedClass: string,
	frame: { width: number; height: number } = DEFAULT_FRAME,
	pseudo?: FloatingActionsPseudo,
	withOverlay = false
): string {
	// Items animate bottom→top: the item closest to the FAB gets --delay: 1.
	const items = ACTIONS.map(([label, icon], i) =>
		itemMarkup(
			label,
			icon,
			ACTIONS.length - i,
			pseudo?.startsWith('item-') && i === 0 ? ` data-pseudo="${pseudo}"` : ''
		)
	).join('');
	const fabPseudo = pseudo?.startsWith('fab-') ? ` data-pseudo="${pseudo}"` : '';
	const stack = `
		<div class="${cls('floating-overlay', withOverlay && isExpanded && 'is--open')}"></div>
		<div id="${uid('floating-actions')}" class="${cls('floating-actions-wrapper', isExpanded && 'is--open', extendedClass)}">
			<div class="floating-items" aria-hidden="${!isExpanded}">${items}</div>
			<div class="floating-button"${fabPseudo} role="button" tabindex="0" aria-expanded="${isExpanded}" aria-label="Toggle actions">
				<i class="icon ph ph-plus"></i>
			</div>
		</div>`;
	return phoneFrame({ title: 'Contacts', content: phoneList(CONTACT_ROWS), overlay: stack, ...frame });
}

/**
 * Mirrors the block's IsHover / IsExpanded behaviour (what the removed runtime
 * did): click or hover toggles `.is--open` on the wrapper and the overlay,
 * Esc and an overlay click close, Enter / Space toggle from the keyboard.
 */
function wireFloatingActions(root: HTMLElement, isHover: boolean): HTMLElement {
	const wrapper = root.querySelector<HTMLElement>('.floating-actions-wrapper')!;
	const overlay = root.querySelector<HTMLElement>('.floating-overlay')!;
	const itemsEl = root.querySelector<HTMLElement>('.floating-items')!;
	const button = root.querySelector<HTMLElement>('.floating-button')!;

	const setOpen = (open: boolean): void => {
		wrapper.classList.toggle('is--open', open);
		overlay.classList.toggle('is--open', open);
		button.setAttribute('aria-expanded', String(open));
		itemsEl.setAttribute('aria-hidden', String(!open));
	};
	const toggle = (): void => setOpen(!wrapper.classList.contains('is--open'));

	if (isHover) {
		wrapper.addEventListener('mouseenter', () => setOpen(true));
		wrapper.addEventListener('mouseleave', () => setOpen(false));
		button.addEventListener('focus', () => setOpen(true));
	} else {
		button.addEventListener('click', toggle);
	}
	overlay.addEventListener('click', () => setOpen(false));
	wrapper.addEventListener('keydown', (e: KeyboardEvent) => {
		if (e.key === 'Escape') setOpen(false);
		if ((e.key === 'Enter' || e.key === ' ') && e.target === button) {
			e.preventDefault();
			toggle();
		}
	});

	return root;
}

export const Playground: Story = {
	render: ({ isExpanded, isHover, extendedClass }) =>
		wireFloatingActions(renderStatic(floatingActionsMarkup(isExpanded, extendedClass)), isHover),
};

// ─── Docs-page examples ──────────────────────────────────────────────────────

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Block defaults — <code>IsExpanded</code> False and <code>IsHover</code> False. The main button toggles the three Floating Actions Items on click; Esc or a click on the overlay closes them.',
			},
		},
	},
	render: () => wireFloatingActions(renderStatic(floatingActionsMarkup(false, '')), false),
};

export const StartsExpanded: Story = {
	tags: ['docs-example'],
	name: 'Starts expanded',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>IsExpanded</code> True — the items are visible as soon as the screen renders (<code>.is--open</code>) and the main button shows the close rotation.',
			},
		},
	},
	render: () => wireFloatingActions(renderStatic(floatingActionsMarkup(true, '')), false),
};

export const HoverTrigger: Story = {
	tags: ['docs-example'],
	name: 'Hover trigger',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>IsHover</code> True — moving the pointer over the stack (or focusing the main button) opens it, leaving closes it. No click is needed.',
			},
		},
	},
	render: () => wireFloatingActions(renderStatic(floatingActionsMarkup(false, '')), true),
};

const SMALL = { width: 260, height: 340 };

/**
 * The one story Chromatic photographs for Floating Actions (light and dark): the FAB
 * stack closed, with the main button hovered, pressed and keyboard-focused, then open
 * (`.is--open` on the wrapper and the overlay), open with the main button focused,
 * and an item button hovered and pressed. Each stack sits in its own small phone
 * screen, the containing block of the fixed stack and overlay, so the states tile.
 * Playground and the Docs-page examples above are not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Hover, press and focus are forced through `storybook-addon-pseudo-states`
 * (`data-pseudo` hooks): the FAB and the item buttons style `:hover` and `:active`,
 * and the FAB draws its ring on `:focus-visible` (a separate rule when open).
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="fab-hover"]', '[data-pseudo="item-hover"]'],
			active: ['[data-pseudo="fab-active"]', '[data-pseudo="item-active"]'],
			focusVisible: ['[data-pseudo="fab-focus"]'],
		},
	},
	render: () =>
		renderStatic(
			labeledBoard(
				[
					{ label: 'Closed', html: floatingActionsMarkup(false, '', SMALL) },
					{ label: 'Closed · button hover', html: floatingActionsMarkup(false, '', SMALL, 'fab-hover') },
					{ label: 'Closed · button pressed', html: floatingActionsMarkup(false, '', SMALL, 'fab-active') },
					{ label: 'Closed · button focus', html: floatingActionsMarkup(false, '', SMALL, 'fab-focus') },
					{ label: 'Open (is--open)', html: floatingActionsMarkup(true, '', SMALL, undefined, true) },
					{ label: 'Open · button focus', html: floatingActionsMarkup(true, '', SMALL, 'fab-focus', true) },
					{ label: 'Open · item hover', html: floatingActionsMarkup(true, '', SMALL, 'item-hover', true) },
					{ label: 'Open · item pressed', html: floatingActionsMarkup(true, '', SMALL, 'item-active', true) },
				],
				{ direction: 'row', wrap: true }
			).outerHTML
		),
};
