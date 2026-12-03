import type { Meta, StoryObj } from '@storybook/html-vite';
import { renderStatic } from '../_helpers/osui';

/**
 * Input — the OutSystems platform **widget**, transcribed to static markup
 * (see Widgets/Button for why the Widgets group is static; ADR-0009).
 *
 * Captured from @outsystems/runtime-widgets-js@6.25.4 under React 17:
 *   `span.input-text` > `input[data-input].<style>[type][placeholder][maxlength][aria-required]`
 *
 * The `span.input-text` wrapper is the widget's own — it is where the validation
 * message is appended at runtime, and OUI styles through it. `mandatory: true`
 * adds `required` plus `aria-required="true"` (see Widgets/Form).
 *
 * CSS contract: `.form-control[data-input]` from
 * src/scss/03-widgets/_inputs-and-textareas.scss.
 */
const meta: Meta = {
	title: 'Widgets/Input',
	// Allow-listed for Chromatic as a whole file until it is rewritten to the gallery shape (ADR-0025).
	parameters: { chromatic: { disableSnapshot: false } },
};
export default meta;
type Story = StoryObj;

export const Default: Story = {
	render: () =>
		renderStatic(`
			<span class="input-text">
				<input data-input="" class="form-control" type="text" placeholder="Enter your name"
					aria-required="false" maxlength="100" value="">
			</span>`),
};
