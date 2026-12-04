import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from './_helpers/osui';
import { cls, extendedClassArgType } from './_helpers/lowcode';
import { labeledBoard } from './_helpers/showcase';
import { phoneFrame, PHONE_WIDTH } from './_helpers/phone';

/**
 * Action Sheet — CSS-only mobile pattern (the low-code block toggles the
 * classes). Contract from src/scss/04-patterns/03-interaction/_action-sheet.scss:
 *
 *   .action-sheet-container             fixed full-screen host; backdrop is its ::after
 *   .action-sheet-container--visible    open state (backdrop fades in, sheet slides up)
 *   .action-sheet-container--animatable enables the slide transition
 *   .action-sheet                       the bottom sheet itself
 *     .action-sheet-buttons > .action-sheet-actions > .btn   one row per action
 *     .action-sheet-cancel > .btn                            cancel row
 *
 * The story wires the open/close toggling inline. Being a phone pattern, every
 * example renders inside a phone-sized app screen (`_helpers/phone.ts`), which is
 * also the containing block that keeps the fixed container in the frame.
 */

interface ActionSheetArgs {
	showCancel: boolean;
	extendedClass: string;
}

const ACTIONS = ['Share', 'Add to favorites', 'Delete'];

/** The phone screen of the Playground and the docs examples, cropped below the 700px default. */
const DEFAULT_FRAME = { width: PHONE_WIDTH, height: 560 };

const meta: Meta<ActionSheetArgs> = {
	title: 'Patterns/Interaction/Action Sheet',
	tags: ['!ui-pending', 'ui-reviewed'],
	argTypes: {
		showCancel: {
			name: 'ShowCancel',
			control: 'boolean',
			description: 'Renders the cancel row below the actions.',
		},
		extendedClass: extendedClassArgType,
	},
	args: { showCancel: true, extendedClass: '' },
};
export default meta;

type Story = StoryObj<ActionSheetArgs>;

/** The screen under the sheet: a selected photo and the button that opens the actions. */
const PHOTO_SCREEN = `
	<div style="display: grid; gap: 16px; padding: 16px;">
		<div style="aspect-ratio: 4 / 3; border-radius: var(--border-radius-md, 16px); background: linear-gradient(135deg, var(--color-neutral-3, #e8e8e8), var(--color-neutral-5, #b8b8b8));"></div>
		<div>
			<div class="font-semi-bold">Lisbon, March 2026</div>
			<div class="font-size-s text-neutral-7">4,032 × 3,024 · 2.4 MB</div>
		</div>
		<button type="button" class="btn btn-primary" data-open>More options</button>
	</div>`;

/** The phone screen with the (optionally pre-opened) sheet over it. */
function actionSheetMarkup(
	{ showCancel, extendedClass }: ActionSheetArgs,
	visible = false,
	actions: readonly string[] = ACTIONS,
	frame: { width: number; height: number } = DEFAULT_FRAME
): string {
	const sheet = `
		<div class="${cls('action-sheet-container', 'action-sheet-container--animatable', visible && 'action-sheet-container--visible', extendedClass)}">
			<div class="action-sheet">
				<div class="action-sheet-buttons">
					${actions.map((a) => `<div class="action-sheet-actions"><button type="button" class="btn">${a}</button></div>`).join('')}
				</div>
				${showCancel ? '<div class="action-sheet-cancel"><button type="button" class="btn" data-cancel>Cancel</button></div>' : ''}
			</div>
		</div>`;
	return phoneFrame({ title: 'Photos', content: PHOTO_SCREEN, overlay: sheet, ...frame });
}

/**
 * Mirrors what the low-code block does with IsOpen: the open button adds
 * `--visible`, the cancel row and a backdrop click remove it.
 */
function wireActionSheet(root: HTMLElement): HTMLElement {
	const container = root.querySelector<HTMLElement>('.action-sheet-container')!;
	const setOpen = (open: boolean): void => {
		container.classList.toggle('action-sheet-container--visible', open);
	};
	root.querySelector('[data-open]')?.addEventListener('click', () => setOpen(true));
	root.querySelector('[data-cancel]')?.addEventListener('click', () => setOpen(false));
	// backdrop click: the ::after overlay is the container itself
	container.addEventListener('click', (e) => {
		if (e.target === container) setOpen(false);
	});
	return root;
}

export const Playground: Story = {
	render: (args) => wireActionSheet(renderStatic(actionSheetMarkup(args))),
};

// ─── Docs-page examples ──────────────────────────────────────────────────────

const PHOTO_ACTIONS = ['Share photo', 'Save to album', 'Delete photo'];

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Three actions for a selected photo. <code>IsOpen</code> is False until the button sets it, then the backdrop fades in and the sheet slides up; Cancel or a backdrop tap closes it.',
			},
		},
	},
	render: () =>
		wireActionSheet(renderStatic(actionSheetMarkup({ showCancel: true, extendedClass: '' }, false, PHOTO_ACTIONS))),
};

export const OpenState: Story = {
	tags: ['docs-example'],
	name: 'Open state',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: '<code>IsOpen</code> is True, so the sheet renders already open (<code>.action-sheet-container--visible</code>). Bind IsOpen to a Boolean variable and reset it in <code>OnClose</code>.',
			},
		},
	},
	render: () =>
		wireActionSheet(renderStatic(actionSheetMarkup({ showCancel: true, extendedClass: '' }, true, PHOTO_ACTIONS))),
};

/** Small phone screen for one gallery cell. */
const GALLERY_FRAME = { width: 300, height: 400 };

/**
 * The one story Chromatic photographs for Action Sheet (light and dark): the closed
 * screen, the sheet open with and without the cancel row, and the keyboard focus ring
 * on an action row and on the cancel row. Each sheet is pinned open
 * (`--visible`) in its own small phone screen, the containing block of the fixed
 * container, so the open states tile. Playground and the Docs-page examples above are
 * not snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * The focus rings are on `.action-sheet-actions > .btn:focus-visible` (which also
 * styles the row through `:has(.btn:focus-visible)`) and
 * `.action-sheet-cancel > .btn:focus-visible`, forced through
 * `storybook-addon-pseudo-states` (`data-pseudo` hooks).
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: { focusVisible: ['[data-pseudo="action-sheet-focus"]'] },
	},
	render: () => {
		const withCancel = { showCancel: true, extendedClass: '' };
		const focusOn = (html: string, button: string): string =>
			html.replace(`class="btn"${button}`, `class="btn" data-pseudo="action-sheet-focus"${button}`);
		return renderStatic(
			labeledBoard(
				[
					{ label: 'Closed', html: actionSheetMarkup(withCancel, false, ACTIONS, GALLERY_FRAME) },
					{ label: 'Open · with cancel', html: actionSheetMarkup(withCancel, true, ACTIONS, GALLERY_FRAME) },
					{
						label: 'Open · without cancel',
						html: actionSheetMarkup({ showCancel: false, extendedClass: '' }, true, ACTIONS, GALLERY_FRAME),
					},
					{
						label: 'Keyboard focus · action',
						html: focusOn(actionSheetMarkup(withCancel, true, ACTIONS, GALLERY_FRAME), '>Share'),
					},
					{
						label: 'Keyboard focus · cancel',
						html: focusOn(actionSheetMarkup(withCancel, true, ACTIONS, GALLERY_FRAME), ' data-cancel'),
					},
				],
				{ direction: 'row', wrap: true }
			).outerHTML
		);
	},
};
