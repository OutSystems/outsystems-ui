import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendedClassArgType } from '../_helpers/lowcode';
import {
	type Device,
	deviceArgType,
	enableA11yArgType,
	layoutNoHeader,
	menuVisibleArgType,
	pseudoMenuLink,
	pseudoSkipNav,
	renderLayout,
	renderLayoutGallery,
} from './_shell';

/**
 * Layout — the header-less side menu layout introduced with the new Layouts feature.
 * "Adds a layout with a menu on the side, most used in applications with several menu
 * items."
 *
 *   .layout.layout-side.layout-side-no-header.aside-visible[.has-accessible-features]
 *     a.skip-nav
 *     aside.aside-navigation[role=complementary] > div > [Menu block]
 *     .main
 *       #OnlyInMobileView > [MenuIcon]        the hamburger shown on tablet and phone
 *       .content > .main-content[role=main] … + footer.content-bottom > .footer
 *
 * There is no header: the menu is always visible on desktop, and on tablet and phone a
 * bare menu icon above the content opens it. Inputs mirror the block:
 * EnableAccessibilityFeatures, ExtendedClass.
 */
interface Args {
	device: Device;
	menuVisible: boolean;
	enableAccessibilityFeatures: boolean;
	extendedClass: string;
}

const meta: Meta<Args> = {
	title: 'Layouts/Layout',
	argTypes: {
		device: deviceArgType,
		menuVisible: menuVisibleArgType,
		enableAccessibilityFeatures: enableA11yArgType,
		extendedClass: extendedClassArgType,
	},
	args: { device: 'desktop', menuVisible: false, enableAccessibilityFeatures: false, extendedClass: '' },
};
export default meta;

type Story = StoryObj<Args>;

const render = (args: Args) => renderLayout(layoutNoHeader(args), { device: args.device });

export const Playground: Story = { render };

const base: Args = meta.args as Args;

/**
 * The desktop story Chromatic photographs for Layout (light and dark): the always-visible
 * side menu with its active, hovered and keyboard-focused links, then the focused skip link.
 * Playground is not snapshotted (project-wide `disableSnapshot: true` in preview.ts,
 * ADR-0025).
 *
 * The device is a body class, so tablet and phone have their own galleries below. Hover and
 * focus are forced through `storybook-addon-pseudo-states` (`data-pseudo` hooks): a static
 * canvas cannot hold a pointer or focus, the link ring is the global `a:focus-visible` one,
 * and the skip link only shows on `:focus-visible` / `:active`.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="layout-link-hover"]'],
			focusVisible: ['[data-pseudo="layout-link-focus"]', '[data-pseudo="layout-skip-focus"]'],
		},
	},
	render: () =>
		renderLayoutGallery(
			[
				{
					label: 'Links: active, hover (Orders), focus (Reports)',
					template: pseudoMenuLink(
						pseudoMenuLink(layoutNoHeader(base), 'Orders', 'layout-link-hover'),
						'Reports',
						'layout-link-focus'
					),
				},
				{ label: 'Skip link focused', template: pseudoSkipNav(layoutNoHeader(base), 'layout-skip-focus') },
			],
			{ device: 'desktop' }
		),
};

/**
 * The tablet story Chromatic photographs for Layout (light and dark): the menu closed
 * behind the hamburger, then open. Its own story because the device is a body class shared
 * by the whole canvas.
 */
export const GalleryTablet: Story = {
	name: 'Gallery, tablet',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderLayoutGallery(
			[
				{ label: 'Tablet · menu closed', template: layoutNoHeader(base) },
				{ label: 'Tablet · menu open', template: layoutNoHeader({ ...base, menuVisible: true }) },
			],
			{ device: 'tablet' }
		),
};

/**
 * The phone story Chromatic photographs for Layout (light and dark): the menu closed and
 * open, side by side. Its own story because the device is a body class shared by the whole
 * canvas.
 */
export const GalleryPhone: Story = {
	name: 'Gallery, phone',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderLayoutGallery(
			[
				{ label: 'Phone · menu closed', template: layoutNoHeader(base) },
				{ label: 'Phone · menu open', template: layoutNoHeader({ ...base, menuVisible: true }) },
			],
			{ device: 'phone', direction: 'row' }
		),
};
