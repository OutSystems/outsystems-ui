import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendedClassArgType } from '../_helpers/lowcode';
import { type Device, deviceArgType, enableA11yArgType, layoutBlank, renderLayout } from './_shell';

/**
 * LayoutBlank — "Adds a basic layout with a single placeholder." No header, menu or
 * footer: just the content column.
 *
 *   .layout.blank[.has-accessible-features]
 *     .main > .content > .main-content[role=main]   (Content placeholder)
 *
 * Inputs mirror the block: EnableAccessibilityFeatures, ExtendedClass.
 */
interface Args {
	device: Device;
	enableAccessibilityFeatures: boolean;
	extendedClass: string;
}

const meta: Meta<Args> = {
	title: 'Layouts/Layout Blank',
	argTypes: {
		device: deviceArgType,
		enableAccessibilityFeatures: enableA11yArgType,
		extendedClass: extendedClassArgType,
	},
	args: { device: 'desktop', enableAccessibilityFeatures: false, extendedClass: '' },
	// Allow-listed for Chromatic as a whole file until it is rewritten to the gallery shape (ADR-0025).
	parameters: { chromatic: { disableSnapshot: false } },
};
export default meta;

type Story = StoryObj<Args>;

const render = (args: Args) => renderLayout(layoutBlank(args), { device: args.device });

export const Playground: Story = { render };

export const Phone: Story = {
	args: { device: 'phone' },
	render,
};
