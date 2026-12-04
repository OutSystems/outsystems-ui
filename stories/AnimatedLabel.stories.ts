import type { Meta, StoryObj } from '@storybook/html-vite';
import { createAndInit, osuiRoot, renderPattern, uid } from './_helpers/osui';

const meta: Meta = {
	title: 'Patterns/Interaction/Animated Label',
};
export default meta;

type Story = StoryObj;

// Builds a single Animated Label skeleton + boots the pattern.
// `value`/`disabled`/`invalid` drive the Figma v3.0.0 states:
//   - empty            → Default (resting label)
//   - value            → Filled (floating label, .active added on build)
//   - disabled         → Disabled (muted surface + label)
//   - invalid + value  → Error (danger border + message)
// Hover and Focus are pure pseudo-states (:hover on the root, :focus-visible on the
// input); the Gallery forces them through `pseudo` (a `data-pseudo` hook on the root).
type AnimatedLabelArgs = {
	label?: string;
	value?: string;
	disabled?: boolean;
	invalid?: boolean;
	pseudo?: string;
};

function animatedLabel({
	label = 'Label',
	value = '',
	disabled = false,
	invalid = false,
	pseudo = '',
}: AnimatedLabelArgs): HTMLElement {
	const id = uid('animated-label');
	const inputId = `${id}-input`;
	const controlClass = invalid ? 'form-control not-valid' : 'form-control';
	const template = `
		<div ${osuiRoot(id)} class="animated-label"${pseudo ? ` data-pseudo="${pseudo}"` : ''} style="max-width:280px;">
			<div class="animated-label-text"><label for="${inputId}" data-label>${label}</label></div>
			<div class="animated-label-input">
				<input id="${inputId}" class="${controlClass}" type="text" data-input value="${value}" ${disabled ? 'disabled' : ''} />
				${invalid ? '<span class="validation-message feedback-message-error">Error message</span>' : ''}
			</div>
		</div>`;
	return renderPattern(template, (_root, register) => {
		const instance = createAndInit('AnimatedLabelAPI', id, {}, register);
		// A pre-filled input only floats once the framework calls updateOnRender():
		// build() runs _inputStateToggle() before `isBuilt` is set, so it no-ops.
		// Service Studio calls updateOnRender() after render; mirror that here.
		instance?.updateOnRender?.();
	});
}

type DefaultArgs = {
	disabled: boolean;
};

export const Playground: StoryObj<DefaultArgs> = {
	args: {
		disabled: false,
	},
	argTypes: {
		disabled: {
			name: 'Disabled',
			control: 'boolean',
			description: 'Disables the input and mutes the field surface + label.',
		},
	},
	render: ({ disabled }) => animatedLabel({ label: 'Full name', disabled }),
};

export const BasicUsage: Story = {
	tags: ['docs-example'],
	name: 'Basic usage',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'An empty field: the label rests inside the input and floats to the top edge on focus or as soon as a value is typed.',
			},
		},
	},
	render: () => animatedLabel({ label: 'Full name' }),
};

export const PrefilledValue: Story = {
	tags: ['docs-example'],
	name: 'Pre-filled value',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'When the Input already holds a value on render, the runtime adds the `active` class and the label starts floating — no focus needed.',
			},
		},
	},
	render: () => animatedLabel({ label: 'Email address', value: 'ana.silva@example.com' }),
};

export const ErrorState: Story = {
	tags: ['docs-example'],
	name: 'Error state',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'Validation comes from the Input widget: when it is not valid the platform adds `not-valid` and the validation message, and the Animated Label colours the label and border to match.',
			},
		},
	},
	render: () => animatedLabel({ label: 'Full name', value: 'Filled text', invalid: true }),
};

export const Disabled: Story = {
	tags: ['docs-example'],
	name: 'Disabled',
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				story: 'A disabled Input mutes the field surface and the floating label together, so the read-only value still reads as part of the form.',
			},
		},
	},
	render: () => animatedLabel({ label: 'Employee ID', value: 'EMP-10482', disabled: true }),
};

/**
 * The one story Chromatic photographs for Animated Label (light and dark): the resting,
 * filled, hovered, keyboard-focused, disabled and error fields on one canvas (the Figma
 * v3.0.0 state set). Playground and the Docs-page examples above are not snapshotted
 * (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks on the `.animated-label` root): the hover border is
 * `.animated-label:hover:not(:focus-within)` on the root and the focus ring is the
 * input's `:focus-visible`, and a static canvas can hold neither a pointer nor a caret.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="animated-label-hover"]'],
			focusVisible: [
				'[data-pseudo="animated-label-focus"] .form-control[data-input]',
				'[data-pseudo="animated-label-error-focus"] .form-control[data-input]',
			],
			focusWithin: ['[data-pseudo="animated-label-focus"]', '[data-pseudo="animated-label-error-focus"]'],
		},
	},
	render: () => {
		const cells: ReadonlyArray<{ caption: string; args: AnimatedLabelArgs }> = [
			{ caption: 'Default', args: { label: 'Full name' } },
			{ caption: 'Filled', args: { label: 'Full name', value: 'Ana Silva' } },
			{ caption: 'Hover', args: { label: 'Full name', pseudo: 'animated-label-hover' } },
			{
				caption: 'Focus, filled',
				args: { label: 'Full name', value: 'Ana Silva', pseudo: 'animated-label-focus' },
			},
			{ caption: 'Disabled', args: { label: 'Employee ID', disabled: true } },
			{ caption: 'Disabled, filled', args: { label: 'Employee ID', value: 'EMP-10482', disabled: true } },
			{ caption: 'Error', args: { label: 'Full name', value: 'Filled text', invalid: true } },
			{
				caption: 'Error, focus',
				args: { label: 'Full name', value: 'Filled text', invalid: true, pseudo: 'animated-label-error-focus' },
			},
		];
		const board = document.createElement('div');
		board.style.cssText =
			'align-items:flex-start;display:grid;gap:32px 48px;grid-template-columns:repeat(2, 280px);';
		for (const cell of cells) {
			const item = document.createElement('div');
			const caption = document.createElement('div');
			caption.textContent = cell.caption;
			caption.style.cssText =
				'color:var(--color-text-subtle);font-family:monospace;font-size:0.8125rem;margin-bottom:8px;';
			item.append(caption, animatedLabel(cell.args));
			board.append(item);
		}
		return board;
	},
};
