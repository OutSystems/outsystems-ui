import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendedClassArgType } from '../_helpers/lowcode';
import {
	type Device,
	deviceArgType,
	enableA11yArgType,
	layoutBlank,
	renderLayout,
	renderLayoutGallery,
} from './_shell';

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
};
export default meta;

type Story = StoryObj<Args>;

const render = (args: Args) => renderLayout(layoutBlank(args), { device: args.device });

export const Playground: Story = { render };

const base: Args = meta.args as Args;

/**
 * The desktop story Chromatic photographs for Layout Blank (light and dark): the single
 * content column with its desktop page gutter. Playground is not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025). The device is a body class, so the phone
 * has its own gallery below. The layout has no interactive element of its own, so there is
 * no pseudo-state to force.
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () => renderLayoutGallery([{ label: 'Desktop', template: layoutBlank(base) }], { device: 'desktop' }),
};

/**
 * The phone story Chromatic photographs for Layout Blank (light and dark): the narrower page
 * gutter. Its own story because the device is a body class shared by the whole canvas.
 */
export const GalleryPhone: Story = {
	name: 'Gallery, phone',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () => renderLayoutGallery([{ label: 'Phone', template: layoutBlank(base) }], { device: 'phone' }),
};
