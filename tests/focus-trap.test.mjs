import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { loadNamespaceFile } from './helpers/load-namespace.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function createTrap(options = {}) {
	const events = [];
	const children = [];
	const target = {
		prepend(element) {
			children.unshift(element);
		},
		append(element) {
			children.push(element);
		},
	};
	function element(name) {
		const listeners = new Map();
		return {
			tabIndex: 0,
			closest() {
				return target;
			},
			focus() {
				events.push(name);
				listeners.get('focus')?.();
			},
			addEventListener(event, callback) {
				listeners.set(event, callback);
			},
			removeEventListener(event) {
				listeners.delete(event);
			},
			remove() {
				children.splice(children.indexOf(this), 1);
			},
		};
	}
	children.push(element('first'), element('last'));
	let sentinelCount = 0;
	const { OSFramework } = await loadNamespaceFile(
		path.join(root, 'src/scripts/OSFramework/OSUI/Behaviors/FocusTrap.ts'),
		{
			document: { createElement: () => element('sentinel-' + ++sentinelCount) },
			GlobalEnum: {
				HTMLElement: { Span: 'span' },
				HTMLEvent: { Focus: 'focus' },
				DataBlocksTag: { DataBlock: '[data-block]' },
				FocusTrapClasses: { FocusTrapBottom: 'bottom', FocusTrapTop: 'top' },
			},
			Constants: { AccessibilityHideElementClass: 'hidden' },
			Helper: {
				Dom: {
					GetFocusableElements: (_, includeHidden) =>
						children.filter((child) => includeHidden || child.tabIndex >= 0),
					Styles: { AddClass() {} },
				},
				A11Y: {
					TabIndexFalse: (el) => {
						el.tabIndex = -1;
					},
					TabIndexTrue: (el) => {
						el.tabIndex = 0;
					},
					AriaHiddenTrue() {},
					AriaHiddenFalse() {},
				},
			},
		}
	);
	const trap = new OSFramework.OSUI.Behaviors.FocusTrap({ focusTargetElement: target, ...options });
	trap.enableForA11y();
	return { trap, events };
}

test('bottom sentinel wraps directly to the first element without refocusing the last', async () => {
	const { trap, events } = await createTrap();
	trap.topElement.focus();
	events.length = 0;
	trap.bottomElement.focus();
	assert.deepEqual(events, ['sentinel-2', 'first']);
});

test('top sentinel preserves initial entry and subsequent backward wrapping', async () => {
	const { trap, events } = await createTrap();
	trap.topElement.focus();
	assert.deepEqual(events, ['sentinel-1', 'first']);
	events.length = 0;
	trap.topElement.focus();
	assert.deepEqual(events, ['sentinel-1', 'last']);
});

test('bottom entry marks the first element as visited', async () => {
	const { trap, events } = await createTrap();
	trap.bottomElement.focus();
	events.length = 0;
	trap.topElement.focus();
	assert.deepEqual(events, ['sentinel-1', 'last']);
});

test('custom focus callbacks retain control of both boundaries', async () => {
	const calls = [];
	const { trap, events } = await createTrap({
		focusTopCallback: () => calls.push('top'),
		focusBottomCallback: () => calls.push('bottom'),
	});
	trap.topElement.focus();
	trap.bottomElement.focus();
	assert.deepEqual(events, ['sentinel-1', 'sentinel-2']);
	assert.deepEqual(calls, ['top', 'bottom']);
});

test('disabling and reopening resets initial top entry', async () => {
	const { trap, events } = await createTrap();
	trap.topElement.focus();
	trap.disableForA11y();
	trap.enableForA11y();
	events.length = 0;
	trap.topElement.focus();
	assert.deepEqual(events, ['sentinel-1', 'first']);
});
