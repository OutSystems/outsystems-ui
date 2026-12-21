import type { StorybookConfig } from '@storybook/html-vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import remarkGfm from 'remark-gfm';
import type { Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const distFolder = path.join(repoRoot, 'dist');
// Set by the public Storybook upload only (.github/workflows/chromatic-public.yaml). See experimental_indexers.
const isPublicBuild = process.env.STORYBOOK_PUBLIC === 'true';

// ─── Platform base CSS (vendored, Storybook-only) ──────────────────────────────
// In a real OutSystems app the platform loads a base layer BEFORE the theme (OUI).
// It establishes the structural form of the data-attribute widgets ([data-checkbox],
// [data-switch], [data-input], [data-upload], …) — including the pseudo-element
// `content` that generates the checkbox box and the switch track + thumb.
// `.storybook/platform/platform-core.css` is a tracked, Storybook-only copy of it,
// served below via `staticDirs` and linked by `preview-head.html` ahead of the OUI
// stylesheet. Its header records the source package version and the refresh trigger.
//
// It used to be generated here on every startup from @outsystems/runtime-widgets-js,
// which made the whole Storybook — and therefore the Chromatic workflow — depend on
// the internal Azure Artifacts feed. The Widgets stories are now static
// transcriptions of the widgets' real DOM, so this repo needs no internal package at
// all: `npm i && npm run build && npm run build-storybook` works from any clone, and
// every branch, fork and CI event renders the identical, complete story set.
// See docs-internal/adr/ADR-0009.

/**
 * Dev-bundle fallback for /osui/*.
 *
 * `preview-head.html` (and the Theme toolbar toggle) load the PRODUCTION file
 * names (`ODC.OutSystemsUI.{css,js}`), but `npm run dev -- --target ODC` wipes
 * `dist/` and emits only `dev.`-prefixed files. Without this fallback, running
 * Storybook against a dev watch build 404s the whole OUI bundle.
 *
 * When a requested `/osui/<name>` is missing from `dist/` but `dist/dev.<name>`
 * exists, serve the dev file instead. Static-dir serving (sirv) falls through
 * to the Vite middleware chain on a miss, which is where this plugin runs.
 * Dev-server only — `storybook build` copies staticDirs verbatim and expects a
 * prior production build, as before.
 */
function osuiDevBundleFallback(): Plugin {
	const contentTypes: Record<string, string> = {
		'.css': 'text/css',
		'.js': 'text/javascript',
		'.map': 'application/json',
	};
	return {
		name: 'osui-dev-bundle-fallback',
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const url = (req.url ?? '').split('?')[0];
				if (!url.startsWith('/osui/')) {
					return next();
				}
				const requested = url.slice('/osui/'.length);
				// Only flat file names — no nested paths, no traversal, not already dev-prefixed.
				if (
					requested === '' ||
					/[/\\]/.test(requested) ||
					requested.includes('..') ||
					requested.startsWith('dev.')
				) {
					return next();
				}
				const prodPath = path.join(distFolder, requested);
				const devPath = path.join(distFolder, `dev.${requested}`);
				if (fs.existsSync(prodPath) || !fs.existsSync(devPath)) {
					return next();
				}
				res.setHeader('Content-Type', contentTypes[path.extname(requested)] ?? 'application/octet-stream');
				res.setHeader('Cache-Control', 'no-store');
				fs.createReadStream(devPath).pipe(res);
			});
		},
	};
}

/**
 * Storybook for OutSystems UI.
 *
 * Unlike the design-tokens Storybook (React, docs-only), this one drives the
 * COMPILED OUI library directly: the production bundle (`dist/`) and the
 * provider vendor libs (Flatpickr, Splide, …) are loaded as classic <script>
 * tags via `preview-head.html`, exposing `OutSystems.OSUI.*` / `window.flatpickr`
 * etc. as globals. Each story renders the HTML skeleton a pattern expects and
 * calls its public `Create(id, configs)` API — exactly what OutSystems Service
 * Studio does at runtime, transcribed to high-code.
 *
 * Prerequisite: build the library so `dist/` is populated — either `npm run build`
 * (production names, `ODC.OutSystemsUI.{js,css}`) or `npm run dev -- --target ODC`
 * (dev watch, `dev.`-prefixed names — resolved by the osuiDevBundleFallback plugin
 * above). Files are served from `/osui`.
 */
const config: StorybookConfig = {
	// The stories a pattern's Docs page embeds (tagged `docs-example`) are docs-only: they
	// stay out of the sidebar, like on Mobile UI, but are still built and reachable by URL.
	// The sidebar shows Docs, Playground and the variants. Whether Chromatic photographs a
	// story is a separate, per-story opt-in (`chromatic.disableSnapshot`, see preview.ts):
	// a tag cannot drive it.
	tags: {
		'docs-example': { hideFromSidebar: true },
	},
	// Widget stories are static transcriptions (ADR-0009) — always include the full tree.
	stories: ['../stories/**/*.mdx', '../stories/**/*.stories.@(js|jsx|ts|tsx)'],
	// The public Storybook (the Chromatic custom domain) leaves out the `Gallery*` stories:
	// they are the visual-test canvases Chromatic photographs (ADR-0025), not documentation.
	// They share their files with the public stories, so a `stories` glob cannot drop them;
	// this wrapper removes them from the index instead, so they get no sidebar entry and no
	// URL. Only a build with STORYBOOK_PUBLIC=true filters (chromatic-public.yaml, which
	// feeds the custom domain); local runs and the Chromatic test builds keep them. A Docs page must
	// therefore never embed a `Gallery*` story, or the public build fails. See ADR-0026.
	experimental_indexers: (indexers) =>
		isPublicBuild
			? indexers.map((indexer) => ({
					...indexer,
					createIndex: async (fileName, options) =>
						(await indexer.createIndex(fileName, options)).filter(
							(entry) => !(entry.type === 'story' && /^Gallery/.test(entry.exportName))
						),
				}))
			: indexers,
	addons: [
		// remark-gfm enables GitHub-flavoured markdown in MDX docs pages — notably
		// tables (used by the CSS Architecture / CSS API Reference pages). Without
		// it, MDX renders pipe-tables as literal text.
		{
			name: '@storybook/addon-docs',
			options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
		},
		'@chromatic-com/storybook',
		// Forces :hover/:active/:focus states by rewriting the loaded stylesheets'
		// own rules (`:hover` → `.pseudo-hover`), so state-gallery stories exercise
		// the REAL compiled OUI CSS instead of hand-copied simulations.
		'storybook-addon-pseudo-states',
	],
	framework: {
		name: '@storybook/html-vite',
		options: {},
	},
	staticDirs: [
		// Manager-chrome assets (brand logo referenced by Theme.js) → /assets/*
		{ from: path.join(__dirname, 'assets'), to: '/assets' },
		// Favicon set → site root. Storybook's `favicon` preset picks up `favicon.ico` from a
		// staticDir mapped to `/` (so `/favicon.ico` is ours); the <link> tags that select the
		// right size per browser live in manager-head.html.
		{ from: path.join(__dirname, 'favicon'), to: '/' },
		// Agent documentation (generated by `npm run docs:ai`) → site root, so `/llms.txt` sits
		// where the llms.txt convention expects it and its relative links (llms-components.txt,
		// schema/configs/*.json, …) resolve. Rendered by the "llms.txt" docs page.
		{ from: path.join(repoRoot, 'docs-ai'), to: '/' },
		// OutSystems core platform base CSS (vendored, loaded BEFORE the OUI theme) → /platform/*
		{ from: path.join(__dirname, 'platform'), to: '/platform' },
		// Compiled OUI bundle (built by gulp) → served at /osui/*
		{ from: path.join(repoRoot, 'dist'), to: '/osui' },
		// Pre-migration CSS snapshot (Phase 0 baseline) → served at /classic-theme/*
		// Used by the "Theme" toolbar toggle to compare the classic look against the new token theme.
		{ from: path.join(repoRoot, 'classic-theme'), to: '/classic-theme' },
		// FontAwesome 4.7 — the default icon font (font-family: 'FontAwesome').
		// Serve the whole package so the CSS's relative ../fonts/* URLs resolve.
		{ from: path.join(repoRoot, 'node_modules/font-awesome'), to: '/vendor/font-awesome' },
		// Phosphor — the default icon font (font-family: 'Phosphor'), togglable in the toolbar.
		// regular/style.css references ./Phosphor.woff2, so serve that folder directly.
		{ from: path.join(repoRoot, 'node_modules/@phosphor-icons/web/src/regular'), to: '/vendor/phosphor' },
		// Phosphor fill weight (font-family: 'Phosphor-Fill', class `.ph-fill`) — used where a
		// solid glyph is needed (e.g. the Rating filled star). Served as its own folder so the
		// fill style.css can resolve its relative ./Phosphor-Fill.woff2.
		{ from: path.join(repoRoot, 'node_modules/@phosphor-icons/web/src/fill'), to: '/vendor/phosphor-fill' },
		// Provider vendor libraries (window globals + CSS) → served at /vendor/*
		{ from: path.join(repoRoot, 'node_modules/flatpickr/dist'), to: '/vendor/flatpickr' },
		{ from: path.join(repoRoot, 'node_modules/@splidejs/splide/dist'), to: '/vendor/splide' },
		{ from: path.join(repoRoot, 'node_modules/nouislider/dist'), to: '/vendor/nouislider' },
		{ from: path.join(repoRoot, 'node_modules/wnumb'), to: '/vendor/wnumb' },
		// FloatingUI — the OUI bundle positions tooltips/balloons via `window.FloatingUIDOM`
		// (which needs `window.FloatingUICore`). Served as UMD globals, loaded core → dom.
		{ from: path.join(repoRoot, 'node_modules/@floating-ui/core/dist'), to: '/vendor/floating-ui-core' },
		{ from: path.join(repoRoot, 'node_modules/@floating-ui/dom/dist'), to: '/vendor/floating-ui-dom' },
		{ from: path.join(repoRoot, 'node_modules/virtual-select-plugin/dist'), to: '/vendor/virtual-select' },
		// PhotoSwipe 4.1.0 — the version the OutSystems platform ships for the Lightbox
		// Image block. Not bundled by this library (the block is low-code only); OUI only
		// restyles the overlay chrome. Serve the whole `dist` so `default-skin.css` can
		// resolve its relative sprite URLs (default-skin.png/.svg, preloader.gif).
		{ from: path.join(repoRoot, 'node_modules/photoswipe/dist'), to: '/vendor/photoswipe' },
	],
	viteFinal(viteConfig) {
		viteConfig.plugins = [...(viteConfig.plugins ?? []), osuiDevBundleFallback()];
		return viteConfig;
	},
	// Sidebar order (moved here from preview.ts `options.storySort` in Storybook 11). Same
	// algorithm as the built-in `order` sort; within one component, the Docs page comes first,
	// then the stories its page embeds (tagged `docs-example`, hidden from the sidebar by `tags`
	// above, so this only orders the index), then the remaining stories in file order.
	storySorts: [
		(a, b) => {
			const ORDER = [
				'Welcome',
				'Getting Started',
				'Migration',
				'llms.txt',
				'Component Library',
				'Design system',
				[
					'Colors',
					'Typography',
					'Spacing',
					'Borders',
					'Shape',
					'Elevation',
					'Transitions',
					'CSS Architecture',
					'CSS API Reference',
					'Theme Editor',
				],
				'Patterns',
				['Content', 'Interaction', 'Navigation', 'Adaptive', 'Numbers', 'Utilities'],
				'Widgets',
				'Layouts',
				['Layout', 'Layout Blank', 'Side Menu', 'Top Menu', 'Foldable devices'],
			];
			if (a.title === b.title) {
				const rank = (e) => (e.type === 'docs' ? 0 : e.tags?.includes('docs-example') ? 1 : 2);
				return rank(a) - rank(b);
			}
			let order = ORDER;
			const pathA = a.title.trim().split(/\s*\/\s*/);
			const pathB = b.title.trim().split(/\s*\/\s*/);
			for (let depth = 0; pathA[depth] || pathB[depth]; depth++) {
				if (!pathA[depth]) return -1;
				if (!pathB[depth]) return 1;
				const nameA = pathA[depth];
				const nameB = pathB[depth];
				if (nameA !== nameB) {
					let indexA = order.indexOf(nameA);
					let indexB = order.indexOf(nameB);
					if (indexA === -1 && indexB === -1) return 0;
					if (indexA === -1) indexA = order.length;
					if (indexB === -1) indexB = order.length;
					return indexA - indexB;
				}
				const index = order.indexOf(nameA);
				const next = index !== -1 ? order[index + 1] : undefined;
				order = Array.isArray(next) ? next : [];
			}
			return 0;
		},
	],
};

export default config;
