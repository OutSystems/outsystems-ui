import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Text — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `span.<style>` containing the text, with no data attribute of its own.
 *
 * The plainest widget in the set: it exists in the Storybook so the base
 * typography the rest of the widgets inherit is snapshotted somewhere.
 */
const meta: Meta = {
	title: 'Widgets/Text',
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
	render: () => renderStatic(`<span class="">Plain platform Text widget output.</span>`),
};

/**
 * The one story Chromatic photographs for the Text widget (light and dark). The widget
 * has no states or variants, so this is the Default render; it is the opted-in story so
 * the base typography the other widgets inherit is snapshotted (ADR-0025).
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () => renderStatic(`<span class="">Plain platform Text widget output.</span>`),
};
