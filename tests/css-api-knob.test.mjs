import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { privateFallbackKnob } from '../scripts/lib/css-api-knob.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('privateFallbackKnob reads the public knob and its default from a private copy', () => {
	assert.deepEqual(privateFallbackKnob('--_osui-x-top: var(--osui-x-top, var(--os-safe-area-top))'), {
		name: '--osui-x-top',
		fallback: 'var(--os-safe-area-top)',
	});
	assert.deepEqual(
		privateFallbackKnob('--_osui-x-top:var(--osui-x-top, max(var(--a, 0px), var(--b, 0px)))'),
		{ name: '--osui-x-top', fallback: 'max(var(--a, 0px), var(--b, 0px))' },
		'compiled CSS form, nested fallback'
	);
	assert.deepEqual(privateFallbackKnob('  --_osui-x:\n\tvar( --osui-x , 4px )  '), {
		name: '--osui-x',
		fallback: '4px',
	});
});

test('privateFallbackKnob ignores everything that is not exactly a private copy of its own knob', () => {
	assert.equal(privateFallbackKnob('--osui-x: var(--os-safe-area-top)'), null, 'a public declaration');
	assert.equal(privateFallbackKnob('--_osui-x: var(--osui-y, 4px)'), null, 'reads another knob');
	assert.equal(privateFallbackKnob('--_osui-x: var(--osui-x)'), null, 'no default');
	assert.equal(privateFallbackKnob('--_osui-x: var(--osui-x, )'), null, 'empty default');
	assert.equal(privateFallbackKnob('--_osui-x: calc(var(--osui-x, 4px) * 2)'), null, 'not one var()');
	assert.equal(privateFallbackKnob('--_osui-x: var(--osui-x, 4px) var(--y)'), null, 'trailing value');
	assert.equal(privateFallbackKnob('--_other-x: var(--other-x, 4px)'), null, 'not an --osui-* knob');
	assert.equal(privateFallbackKnob('margin-top: var(--osui-x, 4px)'), null, 'not a custom property');
});

test('the CSS API manifest documents the Dropdown Server Side balloon inset from its private copy', () => {
	const manifest = fs.readFileSync(path.join(root, 'stories/_helpers/css-api-manifest.ts'), 'utf8');
	// every entry for the knob, with the selector of the variant it sits in, wherever it sorts in that variant
	const entries = [
		...manifest.matchAll(
			/selector: '([^']+)',\s*properties: \[[^\]]*?\{\s*name: '--osui-dropdown-ss-balloon-safe-area-top',\s*default: '([^']*)'/g
		),
	].map((m) => [m[1], m[2]]);
	assert.deepEqual(
		entries,
		[['.phone', 'var(--os-safe-area-top)']],
		'one entry under .phone, with the generic default rather than the Android one'
	);
	assert.doesNotMatch(manifest, /name: '--_osui-/, 'private copies stay out');
});
