import type { Meta, StoryObj } from '@storybook/html-vite';
import { extendedClassArgType } from '../_helpers/lowcode';
import {
	type Device,
	type MenuBehavior,
	deviceArgType,
	enableA11yArgType,
	hasFixedHeaderArgType,
	layoutSideMenu,
	menuBehaviorArgType,
	menuVisibleArgType,
	pseudoMenuLink,
	renderLayout,
	renderLayoutGallery,
} from './_shell';

/**
 * LayoutSideMenu — "Adds a layout with a menu on the side, most used in applications
 * with several menu items."
 *
 *   .layout.layout-side[.fixed-header].aside-{visible|overlay|expandable}[.has-accessible-features]
 *     a.skip-nav
 *     aside.aside-navigation[role=complementary] > div > [Menu block]
 *     .main
 *       header.header[role=banner] > .header-top > .header-content > [MenuIcon] [ApplicationTitle] .header-navigation
 *       .content > .main-content[role=main] … + footer.content-bottom > .footer
 *
 * Inputs mirror the block: MenuBehavior (SideMenuBehavior: Visible / Overlay /
 * Expandable), HasFixedHeader, EnableAccessibilityFeatures, ExtendedClass. Side menu
 * layouts are full width (no content cap); the menu panel carries the aside hairlines and
 * the 8px link gap from `_layout.scss`.
 */
interface Args {
	device: Device;
	menuVisible: boolean;
	menuBehavior: MenuBehavior;
	hasFixedHeader: boolean;
	enableAccessibilityFeatures: boolean;
	extendedClass: string;
}

const meta: Meta<Args> = {
	title: 'Layouts/Side Menu',
	argTypes: {
		device: deviceArgType,
		menuVisible: menuVisibleArgType,
		menuBehavior: menuBehaviorArgType,
		hasFixedHeader: hasFixedHeaderArgType,
		enableAccessibilityFeatures: enableA11yArgType,
		extendedClass: extendedClassArgType,
	},
	args: {
		device: 'desktop',
		menuVisible: false,
		menuBehavior: 'Visible',
		hasFixedHeader: true,
		enableAccessibilityFeatures: false,
		extendedClass: '',
	},
};
export default meta;

type Story = StoryObj<Args>;

const render = (args: Args) => renderLayout(layoutSideMenu(args), { device: args.device });

export const Playground: Story = { render };

const base: Args = meta.args as Args;

/** Desktop side menu with a hovered and a keyboard-focused link, so the gallery shows both. */
const withLinkStates = (template: string): string =>
	pseudoMenuLink(pseudoMenuLink(template, 'Orders', 'side-menu-link-hover'), 'Reports', 'side-menu-link-focus');

/**
 * The desktop story Chromatic photographs for Side Menu (light and dark): every menu behavior
 * (Visible, Overlay, Expandable), closed and open, one frame each. Playground is not
 * snapshotted (project-wide `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * The device is a body class, so tablet and phone have their own galleries below. In the
 * Visible frame, a menu link's hover and keyboard focus are forced through
 * `storybook-addon-pseudo-states` (`data-pseudo` hooks): a static canvas cannot hold a
 * pointer, and the focus ring is the global `a:focus-visible` one.
 */
export const Gallery: Story = {
	parameters: {
		chromatic: { disableSnapshot: false },
		controls: { disable: true },
		pseudo: {
			hover: ['[data-pseudo="side-menu-link-hover"]'],
			focusVisible: ['[data-pseudo="side-menu-link-focus"]'],
		},
	},
	render: () =>
		renderLayoutGallery(
			[
				{
					label: 'Visible · links: active, hover (Orders), focus (Reports)',
					template: withLinkStates(layoutSideMenu(base)),
				},
				{ label: 'Overlay · closed', template: layoutSideMenu({ ...base, menuBehavior: 'Overlay' }) },
				{
					label: 'Overlay · menu open',
					template: layoutSideMenu({ ...base, menuBehavior: 'Overlay', menuVisible: true }),
				},
				{ label: 'Expandable · collapsed', template: layoutSideMenu({ ...base, menuBehavior: 'Expandable' }) },
				{
					label: 'Expandable · menu open',
					template: layoutSideMenu({ ...base, menuBehavior: 'Expandable', menuVisible: true }),
				},
			],
			{ device: 'desktop' }
		),
};

/**
 * The tablet story Chromatic photographs for Side Menu (light and dark): the menu closed
 * behind the hamburger, then open over the content. Its own story because the device is a
 * body class shared by the whole canvas.
 */
export const GalleryTablet: Story = {
	name: 'Gallery, tablet',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderLayoutGallery(
			[
				{ label: 'Tablet · menu closed', template: layoutSideMenu(base) },
				{ label: 'Tablet · menu open', template: layoutSideMenu({ ...base, menuVisible: true }) },
			],
			{ device: 'tablet' }
		),
};

/**
 * The phone story Chromatic photographs for Side Menu (light and dark): the menu closed and
 * open, side by side. Its own story because the device is a body class shared by the whole
 * canvas.
 */
export const GalleryPhone: Story = {
	name: 'Gallery, phone',
	parameters: { chromatic: { disableSnapshot: false }, controls: { disable: true } },
	render: () =>
		renderLayoutGallery(
			[
				{ label: 'Phone · menu closed', template: layoutSideMenu(base) },
				{ label: 'Phone · menu open', template: layoutSideMenu({ ...base, menuVisible: true }) },
			],
			{ device: 'phone', direction: 'row' }
		),
};
