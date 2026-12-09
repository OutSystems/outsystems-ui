import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendedClassArgType } from '../_helpers/lowcode';
import {
	type Device,
	deviceArgType,
	enableA11yArgType,
	hasFixedHeaderArgType,
	layoutTopMenu,
	menuVisibleArgType,
	pseudoMenuLink,
	pseudoSkipNav,
	renderLayout,
	renderLayoutGallery,
} from './_shell';

/**
 * LayoutTopMenu — "Adds a layout with the menu on the header, most used in applications
 * with few menu items."
 *
 *   .layout.layout-top[.fixed-header][.has-accessible-features]
 *     .main
 *       header.header[role=banner] > a.skip-nav + .header-top > .header-content
 *         [MenuIcon] [ApplicationTitle] .header-navigation.OSInline > [Menu block]
 *       .content > .main-content[role=main] … + footer.content-bottom > .footer
 *
 * On tablet and phone the `.header-navigation` becomes a fixed drawer and the hamburger
 * opens it (`menu-visible` on the layout). Inputs mirror the block: HasFixedHeader,
 * EnableAccessibilityFeatures, ExtendedClass.
 */
interface Args {
	device: Device;
	menuVisible: boolean;
	hasFixedHeader: boolean;
	enableAccessibilityFeatures: boolean;
	extendedClass: string;
}

const meta: Meta<Args> = {
	title: 'Layouts/Top Menu',
	argTypes: {
		device: deviceArgType,
		menuVisible: menuVisibleArgType,
		hasFixedHeader: hasFixedHeaderArgType,
		enableAccessibilityFeatures: enableA11yArgType,
		extendedClass: extendedClassArgType,
	},
	args: {
		device: 'desktop',
		menuVisible: false,
		hasFixedHeader: true,
		enableAccessibilityFeatures: false,
		extendedClass: '',
	},
};
export default meta;

type Story = StoryObj<Args>;

const render = (args: Args) => renderLayout(layoutTopMenu(args), { device: args.device });

export const Playground: Story = { render };

const base: Args = meta.args as Args;

/**
 * The desktop story Chromatic photographs for Top Menu (light and dark): the header menu with
 * its active, hovered and keyboard-focused links, then the focused skip link. Playground is
 * not snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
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
			hover: ['[data-pseudo="top-menu-link-hover"]'],
			focusVisible: ['[data-pseudo="top-menu-link-focus"]', '[data-pseudo="top-menu-skip-focus"]'],
		},
	},
	render: () =>
		renderLayoutGallery(
			[
				{
					label: 'Links: active, hover (Orders), focus (Reports)',
					template: pseudoMenuLink(
						pseudoMenuLink(layoutTopMenu(base), 'Orders', 'top-menu-link-hover'),
						'Reports',
						'top-menu-link-focus'
					),
				},
				{ label: 'Skip link focused', template: pseudoSkipNav(layoutTopMenu(base), 'top-menu-skip-focus') },
			],
			{ device: 'desktop' }
		),
};

/**
 * The tablet story Chromatic photographs for Top Menu (light and dark): the menu closed
 * behind the hamburger, then open. Its own story because the device is a body class shared
 * by the whole canvas.
 */
export const GalleryTablet: Story = {
	name: 'Gallery, tablet',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderLayoutGallery(
			[
				{ label: 'Tablet · menu closed', template: layoutTopMenu(base) },
				{ label: 'Tablet · menu open', template: layoutTopMenu({ ...base, menuVisible: true }) },
			],
			{ device: 'tablet' }
		),
};

/**
 * The phone story Chromatic photographs for Top Menu (light and dark): the menu closed and
 * open, side by side. Its own story because the device is a body class shared by the whole
 * canvas.
 */
export const GalleryPhone: Story = {
	name: 'Gallery, phone',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderLayoutGallery(
			[
				{ label: 'Phone · menu closed', template: layoutTopMenu(base) },
				{ label: 'Phone · menu open', template: layoutTopMenu({ ...base, menuVisible: true }) },
			],
			{ device: 'phone', direction: 'row' }
		),
};
