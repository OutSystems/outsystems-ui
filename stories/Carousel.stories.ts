import type { Meta, StoryObj } from '@storybook/html-vite';
import { carouselImageSlidesMarkup } from './_helpers/carousel-markup';
import { cfg, osuiRoot, Patterns, renderPattern, uid, type Register } from './_helpers/osui';
import { labeledBoard } from './_helpers/showcase';

/**
 * Carousel — Splide provider. `Create(id, configs, 'Splide')`. Slides are
 * DOM-driven: children of `.osui-carousel__content` inside `.osui-carousel__track`.
 * Requires `window.Splide`.
 */
interface CarouselArgs {
	itemsDesktop: number;
	loop: boolean;
	navigation: string;
	autoPlay: boolean;
}

const SLIDES = ['#1', '#2', '#3', '#4', '#5'];

const meta: Meta<CarouselArgs> = {
	title: 'Patterns/Content/Carousel',
	argTypes: {
		itemsDesktop: {
			control: { type: 'number', min: 1, max: 4 },
			name: 'ItemsPerSlide.Desktop',
			description: 'Number of items visible at once on desktop.',
		},
		loop: {
			control: 'boolean',
			name: 'OptionalConfigs.Loop',
			description: 'Rewinds to the first item after the last one.',
		},
		navigation: {
			control: 'inline-radio',
			options: ['arrows', 'dots', 'both', 'none'],
			name: 'Navigation',
			description: 'Navigation controls to render: Arrows, Dots, Both or None.',
		},
		autoPlay: {
			control: 'boolean',
			name: 'OptionalConfigs.AutoPlay',
			description: 'Advances the slides automatically.',
		},
	},
	args: { itemsDesktop: 1, loop: true, navigation: 'both', autoPlay: false },
};
export default meta;

type Story = StoryObj<CarouselArgs>;

function carouselMarkup(id: string): string {
	const slides = SLIDES.map(
		(s) =>
			`<div style="display:flex;align-items:center;justify-content:center;min-height:140px;width:100%;background:var(--color-neutral-2);border-radius:8px;font-size:32px;">${s}</div>`
	).join('');
	return `
		<div ${osuiRoot(id)} class="osui-carousel" >
			<div class="osui-carousel__track">
				<div class="osui-carousel__content">${slides}</div>
			</div>
		</div>`;
}

function initCarousel(id: string, overrides: Record<string, unknown>, register: Register): void {
	const P = Patterns();
	P.CarouselAPI.Create(
		id,
		cfg({
			ItemsDesktop: 1,
			ItemsTablet: 1,
			ItemsPhone: 1,
			Loop: true,
			Navigation: 'both',
			AutoPlay: false,
			ItemsGap: '8px',
			Height: 'auto',
			StartingPosition: 0,
			...overrides,
		}),
		'Splide'
	);
	P.CarouselAPI.Initialize(id);
	register(() => P.CarouselAPI.Dispose?.(id));
}

export const Playground: Story = {
	render: (args) => {
		const id = uid('carousel');
		return renderPattern(carouselMarkup(id), (_root, register) =>
			initCarousel(
				id,
				{
					ItemsDesktop: args.itemsDesktop,
					ItemsTablet: args.itemsDesktop,
					Loop: args.loop,
					Navigation: args.navigation,
					AutoPlay: args.autoPlay,
				},
				register
			)
		);
	},
};

/**
 * Docs-page variant: image slides (`carousel-demo` wrapper) and the full config
 * built from the story args, including `ExtendedClass`.
 */
function renderCarouselDoc(args: CarouselArgs, demoClass = '', extendedClass = ''): HTMLElement {
	const id = uid('carousel');
	const slides = carouselImageSlidesMarkup();
	const template = `
		<div class="carousel-demo${demoClass ? ` ${demoClass}` : ''}">
			<div ${osuiRoot(id)} class="osui-carousel">
				<div class="osui-carousel__track">
					<div class="osui-carousel__content">${slides}</div>
				</div>
			</div>
		</div>`;
	return renderPattern(template, (_root, register) => {
		const P = Patterns();
		P.CarouselAPI.Create(
			id,
			cfg({
				ItemsDesktop: args.itemsDesktop,
				ItemsTablet: args.itemsDesktop,
				ItemsPhone: 1,
				Loop: args.loop,
				Navigation: args.navigation,
				AutoPlay: args.autoPlay,
				ItemsGap: '8px',
				Height: 'auto',
				StartingPosition: 0,
				ExtendedClass: extendedClass,
			}),
			'Splide'
		);
		P.CarouselAPI.Initialize(id);
		register(() => P.CarouselAPI.Dispose?.(id));
	});
}

/** The Playground as the page's first example — tagged, so it is docs-only like the others. */
export const BasicUsage: Story = {
	...Playground,
	tags: ['docs-example'],
	name: 'Basic usage',
};

export const TwoItemsInfinite: Story = {
	tags: ['docs-example'],
	name: 'Two items (loop)',
	args: { itemsDesktop: 2, loop: true, navigation: 'both' },
	render: (args) => renderCarouselDoc(args, 'carousel-demo--two'),
};

export const ArrowsOnly: Story = {
	tags: ['docs-example'],
	name: 'Arrows only',
	args: { itemsDesktop: 1, loop: true, navigation: 'arrows' },
	render: (args) => renderCarouselDoc(args),
};

export const AutoPlay: Story = {
	tags: ['docs-example'],
	name: 'Autoplay',
	args: { autoPlay: true, navigation: 'dots' },
	render: (args) => renderCarouselDoc(args),
};

export const RoundShape: Story = {
	tags: ['docs-example'],
	name: 'Round shape',
	args: { itemsDesktop: 1, loop: true, navigation: 'both' },
	render: (args) => renderCarouselDoc(args, '', 'shape-round'),
};

/** A Gallery cell: one carousel with its config overrides and the Splide control it forces into a state. */
interface CarouselCell {
	label: string;
	overrides: Record<string, unknown>;
	/** Splide-generated element to force into a pseudo-state, and the state. */
	force?: { selector: string; state: 'hover' | 'focus-visible' };
}

/**
 * The one story Chromatic photographs for Carousel (light and dark): the four Navigation values,
 * 1 / 2 / 3 items per view, the round shape, a non-looping carousel at its first slide (previous
 * arrow disabled), and the arrows and pagination dots forced into hover and keyboard focus.
 * Playground and the Docs-page examples above are not snapshotted (project-wide
 * `disableSnapshot: true` in preview.ts, ADR-0025).
 *
 * The arrows and dots are generated by Splide when the pattern initializes, after
 * `storybook-addon-pseudo-states` has applied its `pseudo` parameter, so `data-pseudo` hooks
 * cannot reach them. The init adds the addon's own state class (`pseudo-hover`,
 * `pseudo-focus-visible`) to the generated element instead; the addon rewrites every `:hover` /
 * `:focus-visible` rule to match that class, so the forced state still comes from the compiled
 * CSS. The delay lets Splide settle.
 */
export const Gallery: Story = {
	parameters: { chromatic: { disableSnapshot: false, delay: 300 }, controls: { disable: true } },
	render: () => {
		const cells: CarouselCell[] = [
			...['both', 'arrows', 'dots', 'none'].map((navigation) => ({
				label: `Navigation: ${navigation}`,
				overrides: { Navigation: navigation },
			})),
			...[2, 3].map((items) => ({
				label: `${items} per view`,
				overrides: { ItemsDesktop: items, ItemsTablet: items },
			})),
			{ label: 'shape-round', overrides: { ExtendedClass: 'shape-round' } },
			{ label: 'Loop: False · previous arrow disabled', overrides: { Loop: false } },
			{
				label: 'next arrow · hover',
				overrides: {},
				force: { selector: '.splide__arrow--next', state: 'hover' },
			},
			{
				label: 'next arrow · keyboard focus',
				overrides: {},
				force: { selector: '.splide__arrow--next', state: 'focus-visible' },
			},
			{
				label: 'pagination dot · hover',
				overrides: { Navigation: 'dots' },
				force: { selector: '.splide__pagination__page:not(.is-active)', state: 'hover' },
			},
			{
				label: 'pagination dot · keyboard focus',
				overrides: { Navigation: 'dots' },
				force: { selector: '.splide__pagination__page.is-active', state: 'focus-visible' },
			},
		];
		const entries = cells.map((cell) => ({ ...cell, id: uid('carousel') }));
		const board = labeledBoard(
			entries.map(({ label, id }) => ({ label, html: `<div style="width:360px;">${carouselMarkup(id)}</div>` })),
			{ direction: 'row', gap: 32, wrap: true }
		);
		return renderPattern(board.outerHTML, (root, register) => {
			for (const { id, overrides, force } of entries) {
				initCarousel(id, overrides, register);
				if (force) {
					root.querySelector(`#${id} ${force.selector}`)?.classList.add(`pseudo-${force.state}`);
				}
			}
		});
	},
};
