import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from './_helpers/osui';
import { cls, extendedClassArgType } from './_helpers/lowcode';
import { labeledBoard, sectionedBoard } from './_helpers/showcase';

/**
 * Chat Message family. Controls mirror the low-code input parameters of the
 * `ChatMessage` block (extracted from the library OML), wired into the shipped markup.
 *
 * Class mappings from src/scss/04-patterns/02-content/_chat-message.scss and
 * src/scss/01-foundations/_icon-library-odc.scss:
 *   DisplayOnRight → `.chat.right` (omit class for left/received layout)
 *   MessageStatus:
 *     Sent     → `.chat-message-status > .chat-message-status_icon` (shows sent icon via --osui-icon-sent)
 *     Received → `.chat-message-status > .chat-message-status_icon-time` (shows time icon)
 *     Read     → `.chat-message-status > .chat-message-status_icon.is-read` (sent icon in green)
 *     Hidden   → `.chat-message-status.hidden` (display:none)
 *     (none)   → plain timestamp text node
 */
const meta: Meta = {
	title: 'Patterns/Content/Chat Message',
};
export default meta;

// ─── Shared status markup ─────────────────────────────────────────────────────

type MessageStatus = 'none' | 'Sent' | 'Received' | 'Read' | 'Hidden';

const MESSAGE_STATUS_OPTIONS: MessageStatus[] = ['none', 'Sent', 'Received', 'Read', 'Hidden'];

function statusMarkup(time: string, status: MessageStatus): string {
	switch (status) {
		case 'Sent':
			return `<div class="chat-message-status"><span class="chat-message-status_icon"></span></div>`;
		case 'Received':
			return `<div class="chat-message-status"><span class="chat-message-status_icon-time"></span></div>`;
		case 'Read':
			return `<div class="chat-message-status"><span class="chat-message-status_icon is-read"></span></div>`;
		case 'Hidden':
			return `<div class="chat-message-status hidden"></div>`;
		default:
			// 'none': fall back to plain timestamp text (the Time param)
			return `<div class="chat-message-status">${time}</div>`;
	}
}

// ─── Docs-page demos (ported from the docs stories) ─────────────────────────
// Positional variant with a centred wrapper; reuses the shared statusMarkup above.

function chatMessageMarkupDoc(
	displayOnRight: boolean,
	message: string,
	initials: string,
	time: string,
	status: MessageStatus,
	extendedClass = ''
): string {
	return `<div style="display:flex;justify-content:center;width:100%;"><div style="max-width:460px;width:100%;">
		<div class="${cls('chat', displayOnRight ? 'right' : 'left', 'OSInline', extendedClass)}" style="margin-bottom:12px;">
			<div class="chat-photo OSInline">
				<div class="avatar border-radius-rounded ${displayOnRight ? 'background-indigo' : 'background-primary'}" role="img" aria-label="user initials, ${initials}">
					<span class="OSFillParent">${initials}</span>
				</div>
			</div>
			<div class="chat-message-wrapper OSInline">
				<div class="chat-message padding OSInline" role="button" tabindex="0"><span>${message}</span></div>
				${statusMarkup(time, status)}
			</div>
		</div>
	</div></div>`;
}

type Story = StoryObj;

// ─── ChatMessage ──────────────────────────────────────────────────────────────

type ChatMessageArgs = {
	displayOnRight: boolean;
	time: string;
	messageStatus: MessageStatus;
	extendedClass: string;
};

function chatMessageMarkup({ displayOnRight, time, messageStatus, extendedClass }: ChatMessageArgs): string {
	return `
		<div style="max-width:460px;">
			<div class="${cls('chat', displayOnRight ? 'right' : 'left', 'OSInline', extendedClass)}" style="margin-bottom:12px;">
				<div class="chat-photo OSInline">
					<div class="avatar border-radius-rounded ${displayOnRight ? 'background-indigo' : 'background-primary'}" role="img" aria-label="user initials, ${displayOnRight ? 'HS' : 'SR'}">
						<span class="OSFillParent">${displayOnRight ? 'HS' : 'SR'}</span>
					</div>
				</div>
				<div class="chat-message-wrapper OSInline">
					<div class="chat-message padding OSInline" role="button" tabindex="0">
						<span>${displayOnRight ? 'Yes — see you then 👍' : 'Hi! Are we still on for the review at 3pm?'}</span>
					</div>
					${statusMarkup(time, messageStatus)}
				</div>
			</div>
		</div>`;
}

const baseArgs: ChatMessageArgs = {
	displayOnRight: false,
	time: '10:24',
	messageStatus: 'none',
	extendedClass: '',
};

export const Playground: StoryObj<ChatMessageArgs> = {
	args: { ...baseArgs },
	argTypes: {
		displayOnRight: {
			name: 'DisplayOnRight',
			control: 'boolean',
			description:
				'When true, the message bubble aligns to the right (sent); when false, to the left (received).',
		},
		time: {
			name: 'Time',
			control: 'text',
			description: 'Time of the message shown in the status area when MessageStatus is none.',
		},
		messageStatus: {
			name: 'MessageStatus',
			control: 'select',
			options: MESSAGE_STATUS_OPTIONS,
			description:
				'Visual status indicator rendered below the bubble. ' +
				'Sent → sent icon; Received → time icon; Read → sent icon (green, .is-read); Hidden → status area hidden; none → plain Time text.',
		},
		extendedClass: extendedClassArgType,
	},
	render: (args) => renderStatic(chatMessageMarkup(args)),
};

export const Received: Story = {
	tags: ['docs-example'],
	name: 'Received',
	parameters: { layout: 'padded' },
	render: () =>
		renderStatic(chatMessageMarkupDoc(false, 'Hi! Are we still on for the review at 3pm?', 'SR', '10:24', 'none')),
};

export const Sent: Story = {
	tags: ['docs-example'],
	name: 'Sent',
	parameters: { layout: 'padded' },
	render: () => renderStatic(chatMessageMarkupDoc(true, 'Yes — see you then 👍', 'HS', '10:24', 'Sent')),
};

export const ReadStatus: Story = {
	tags: ['docs-example'],
	name: 'Read status',
	parameters: { layout: 'padded' },
	render: () => renderStatic(chatMessageMarkupDoc(true, 'Yes — see you then 👍', 'HS', '10:24', 'Read')),
};

/**
 * The one story Chromatic photographs for Chat Message (light and dark): received
 * (left) and sent (right) alignment, and every MessageStatus value on both sides,
 * from the plain timestamp to the hidden status area, on one canvas, so a
 * regression anywhere in the pattern shows up as a diff here. Playground and the
 * Docs-page examples above are not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025). The message has no
 * hover or focus styling, so no pseudo-state is forced.
 */
export const Gallery: StoryObj = {
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderStatic(
			sectionedBoard(
				[false, true].map((displayOnRight) => ({
					title: displayOnRight
						? 'Right (sent) · every MessageStatus'
						: 'Left (received) · every MessageStatus',
					board: labeledBoard(
						MESSAGE_STATUS_OPTIONS.map((messageStatus) => ({
							label: messageStatus,
							html: `<div style="width:460px;">${chatMessageMarkup({ ...baseArgs, displayOnRight, messageStatus })}</div>`,
						})),
						{ direction: 'row', wrap: true }
					),
				}))
			).outerHTML
		),
};
