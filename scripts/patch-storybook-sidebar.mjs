/**
 * Sets the Storybook manager's sidebar row pitch from 28px to 34px: the 32px rows plus 2px gap the
 * OutSystems UI Storybook had before Storybook 11. Storybook 11 draws the sidebar as a virtualized tree
 * whose row positions are computed in JavaScript, so the pitch cannot be changed with CSS; see
 * CONTRIBUTING.md, "Sidebar styling (Storybook 11)".
 *
 * Runs before `storybook dev` and `storybook build` (the `prestorybook` and `prebuild-storybook` npm hooks),
 * so CI applies it too: installs there use --ignore-scripts, which leaves npm run hooks alone. It edits
 * the installed manager bundle in place, does nothing when the edits are already there, and fails when
 * the sidebar code no longer matches, so a Storybook upgrade cannot silently drop them.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROW_HEIGHT = 34;
const UPSTREAM_ROW_HEIGHT = 28;
const CHUNKS_DIR = join(
	dirname(fileURLToPath(import.meta.url)),
	'../node_modules/storybook/dist/manager/sb-manager-chunks'
);
const SIDEBAR_REGION = 'src/manager/components/sidebar/';

/**
 * Lines whose `28` is the row height, by the region (source file) they come from and how many lines match.
 * The two 28px icon-box widths in the same files are not row heights and are left alone.
 */
const ROW_HEIGHT_LINES = [
	{ region: 'treeGeometry.ts', pattern: /y \+= 28 \+ \(hasGap/, count: 1 },
	{ region: 'treeGeometry.ts', pattern: /offsets\[mid\] \+ 28\) <= y/, count: 1 },
	{ region: 'TreeNode.tsx', pattern: /^\s*minHeight: 28,$/, count: 2 },
	{ region: 'TreeRowLayout.ts', pattern: /this\.cachedWidth, 28 \+ gap\)/, count: 1 },
	{ region: 'TreeRowLayout.ts', pattern: /offsets\[ids\.length - 1\] \+ 28 : 0/, count: 1 },
	{ region: 'TreeStickyRows.tsx', pattern: /scrollTop \+ depth \* 28;/, count: 1 },
	{ region: 'TreeStickyRows.tsx', pattern: /> top \+ 28\)/, count: 1 },
	{ region: 'TreeStickyRows.tsx', pattern: /- slot \* 28;/, count: 1 },
	{ region: 'TreeStickyRows.tsx', pattern: /^\s*height: 28,$/, count: 2 },
	{ region: 'Tree.tsx', pattern: /\.length \* 28;/, count: 1 },
	{ region: 'Tree.tsx', pattern: /clientHeight - bottomInset - 28;/, count: 1 },
	{ region: 'Tree.tsx', pattern: /clientHeight - bottomInset - 28\) \/ 2/, count: 1 },
	{ region: 'Tree.tsx', pattern: /offset \+ 28 \+ bottomInset/, count: 1 },
];

const chunk = readdirSync(CHUNKS_DIR)
	.map((name) => join(CHUNKS_DIR, name))
	.find((file) => file.endsWith('.js') && readFileSync(file, 'utf8').includes(`${SIDEBAR_REGION}TreeRowLayout.ts`));
if (!chunk) {
	throw new Error(`No manager chunk with the sidebar tree layout found in ${CHUNKS_DIR}.`);
}

const lines = readFileSync(chunk, 'utf8').split('\n');
let region = '';
const regionOfLine = lines.map((line) => {
	const match = line.match(/^\/\/#region (.*)$/);
	if (match) {
		region = match[1].startsWith(SIDEBAR_REGION) ? match[1].slice(SIDEBAR_REGION.length) : '';
	}
	return region;
});

const patchedPattern = (pattern) => new RegExp(pattern.source.replaceAll(`${UPSTREAM_ROW_HEIGHT}`, `${ROW_HEIGHT}`));
const matchingLines = (wanted, pattern) =>
	lines.map((line, index) => index).filter((index) => regionOfLine[index] === wanted && pattern.test(lines[index]));

if (
	ROW_HEIGHT_LINES.every(
		({ region: wanted, pattern, count }) => matchingLines(wanted, patchedPattern(pattern)).length === count
	)
) {
	process.exit(0);
}

const problems = [];
for (const { region: wanted, pattern, count } of ROW_HEIGHT_LINES) {
	const matches = matchingLines(wanted, pattern);
	if (matches.length !== count) {
		problems.push(`${wanted}: expected ${count} line(s) matching ${pattern}, found ${matches.length}`);
		continue;
	}
	for (const index of matches) {
		lines[index] = lines[index].replaceAll(`${UPSTREAM_ROW_HEIGHT}`, `${ROW_HEIGHT}`);
	}
}
if (problems.length > 0) {
	throw new Error(
		`The Storybook sidebar code changed; review scripts/patch-storybook-sidebar.mjs:\n  ${problems.join('\n  ')}`
	);
}

writeFileSync(chunk, lines.join('\n'));
console.log(`Set the Storybook sidebar row pitch to ${ROW_HEIGHT}px.`);
