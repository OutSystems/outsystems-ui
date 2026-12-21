import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderPattern } from '../_helpers/osui';

/**
 * Link — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `a[data-link][aria-disabled][href]`
 *
 * The live widget routes through react-router (the old story had to wrap it in a
 * `MemoryRouter` for that reason). Routing has no DOM footprint beyond `href`, so
 * transcribing it also drops this story's last non-platform dependency —
 * react-router-dom is no longer needed by the Storybook at all.
 *
 * A disabled Link emits `aria-disabled="true"` and drops `href`.
 *
 * The click handler below only calls `preventDefault()`. `href` is real markup and
 * is kept, but a bare `<a href="/somewhere">` inside the Storybook iframe would
 * navigate the canvas to a 404 — the live widget never did that, because
 * react-router intercepted the click (the old story wrapped it in a
 * `MemoryRouter` for exactly this reason). Swallowing the navigation is the
 * static equivalent of that interception, and it changes no attribute.
 */
const meta: Meta = {
	title: 'Widgets/Link',
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
	render: () =>
		renderPattern(`<a data-link="" aria-disabled="false" class="" href="/somewhere">Go to page</a>`, (root) => {
			root.querySelector<HTMLElement>('[data-link]')?.addEventListener('click', (e) => e.preventDefault());
		}),
};

/** One labelled gallery cell. */
const cell = (label: string, inner: string): string => `
	<div style="display:flex;flex-direction:column;gap:8px;min-width:240px;">
		<code style="font:12px/1.4 monospace;opacity:.7;">${label}</code>
		${inner}
	</div>`;

/** Lays the cells out as a wrapping grid. */
const grid = (cells: string[]): string =>
	`<div style="display:flex;flex-wrap:wrap;gap:24px 32px;align-items:flex-start;">${cells.join('')}</div>`;

/**
 * The one story Chromatic photographs for the Link (light and dark): resting, hover,
 * focus, and disabled (`aria-disabled="true"`, no `href`, as the widget emits it).
 *
 * Hover and focus are forced through `storybook-addon-pseudo-states` (`data-pseudo`
 * hooks): OUI styles both through `a[data-link]:hover, a[data-link]:focus`. Clicks are
 * swallowed as in Default so the canvas never navigates.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="link-hover"]'],
			focus: ['[data-pseudo="link-focus"]'],
		},
	},
	render: () =>
		renderPattern(
			grid([
				cell('Default', `<a data-link="" aria-disabled="false" class="" href="/somewhere">Go to page</a>`),
				cell(
					'Hover',
					`<a data-link="" aria-disabled="false" class="" href="/somewhere" data-pseudo="link-hover">Go to page</a>`
				),
				cell(
					'Focus',
					`<a data-link="" aria-disabled="false" class="" href="/somewhere" data-pseudo="link-focus">Go to page</a>`
				),
				cell('Disabled', `<a data-link="" aria-disabled="true" class="">Go to page</a>`),
			]),
			(root) => {
				root.querySelectorAll<HTMLElement>('[data-link]').forEach((a) =>
					a.addEventListener('click', (e) => e.preventDefault())
				);
			}
		),
};
