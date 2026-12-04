import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Label — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `label[data-label][for=<target input id>]`
 *
 * `mandatory: true` appends ` mandatory` to the className — hence the leading
 * space in `class=" mandatory"`, which is emitted verbatim and reproduced. The
 * asterisk is drawn by CSS on `.mandatory`, not by markup.
 *
 * `for=""` is reproduced as emitted: the platform resolves it from the target
 * widget's generated id, which the React capture harness stubbed out. Nothing is
 * gained by inventing an id for a label that has no input beside it — the story
 * exists to snapshot the `.mandatory` treatment, and Widgets/Form covers a label
 * genuinely bound to an input.
 */
const meta: Meta = {
	title: 'Widgets/Label',
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
	render: () => renderStatic(`<label data-label="" class=" mandatory" for="">Email address</label>`),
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
 * The one story Chromatic photographs for the Label (light and dark): the plain label
 * and the ` mandatory` className the widget emits when its target is mandatory, whose
 * asterisk is drawn by `[data-label].mandatory:after` (ADR-0025).
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderStatic(
			grid([
				cell('Default', `<label data-label="" class="" for="">Email address</label>`),
				cell('Mandatory', `<label data-label="" class=" mandatory" for="">Email address</label>`),
			])
		),
};
