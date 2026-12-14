import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadNamespaceFile } from './helpers/load-namespace.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'src/scripts/OSFramework/OSUI/Pattern/SwipeEvents');
const { OSFramework } = await loadNamespaceFile(path.join(dir, 'Enum.ts'));
const Patterns = OSFramework.OSUI.Patterns;
const Enum = Patterns.SwipeEvents.Enum;
const queue = [];
const { OSFramework: framework } = await loadNamespaceFile(
	path.join(root, 'src/scripts/OSFramework/OSUI/Helper/AsyncInvocation.ts'),
	{ OSFramework, window: { setTimeout: (callback) => queue.push(callback) } }
);
await loadNamespaceFile(path.join(dir, 'SwipeEvents.ts'), {
	OSFramework,
	Patterns,
	Enum,
	Helper: framework.OSUI.Helper,
	AbstractPattern: class {},
	SwipeEventsConfig: class {},
});
const { SwipeEvents } = Patterns.SwipeEvents;
const directions = [
	['SwipeLeft', -100, 0],
	['SwipeRight', 100, 0],
	['SwipeUp', 0, -100],
	['SwipeDown', 0, 100],
];
function flush() {
	while (queue.length) queue.shift()();
}
for (const [direction, x, y] of directions) {
	test(direction + ' invokes its independently registered callback once', () => {
		const pattern = new SwipeEvents('test', {});
		let calls = 0;
		pattern.registerCallback(direction, () => calls++);
		pattern.EventGestureEnd(x, y, 100);
		assert.equal(calls, 0);
		flush();
		assert.equal(calls, 1);
	});
}
test('each registered callback receives only its own direction', () => {
	const pattern = new SwipeEvents('test', {});
	const calls = [];
	for (const [direction] of directions) pattern.registerCallback(direction, () => calls.push(direction));
	for (const [direction, x, y] of directions) {
		pattern.EventGestureEnd(x, y, 100);
		flush();
		assert.equal(calls.at(-1), direction);
	}
	assert.deepEqual(
		calls,
		directions.map(([direction]) => direction)
	);
});
test('unregistered directions do not schedule callbacks', () => {
	const pattern = new SwipeEvents('test', {});
	pattern.registerCallback('SwipeRight', () => assert.fail('wrong callback'));
	for (const [direction, x, y] of directions) {
		if (direction !== 'SwipeRight') pattern.EventGestureEnd(x, y, 100);
	}
	assert.equal(queue.length, 0);
});
test('slow and short gestures are ignored', () => {
	const pattern = new SwipeEvents('test', {});
	for (const [direction] of directions) pattern.registerCallback(direction, () => assert.fail('invalid swipe'));
	pattern.EventGestureEnd(5, 0, 10);
	pattern.EventGestureEnd(100, 0, 1000);
	assert.equal(queue.length, 0);
});
