import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { loadNamespaceFile } from './helpers/load-namespace.mjs';

const folder = path.resolve('src/scripts/OSFramework/OSUI/Pattern/Rating');
const OSFramework = {};
const { OSFramework: namespace } = await loadNamespaceFile(path.join(folder, 'Enum.ts'), { OSFramework });
const { Rating } = namespace.OSUI.Patterns;
class AbstractPattern {
	constructor() {}
}
const marker = 'default-tabindex-element';
await loadNamespaceFile(path.join(folder, 'Rating.ts'), {
	OSFramework,
	AbstractPattern,
	RatingConfig: class {},
	Enum: Rating.Enum,
	GlobalEnum: { HTMLElement: { Input: 'input' }, PatternName: { Rating: 'Rating' } },
	Constants: {
		A11YAttributes: { States: { True: 'true', False: 'false' } },
		FocusableTabIndexDefault: marker,
		EmptyString: '',
	},
	Helper: {
		Dom: {
			Styles: {
				ContainsClass: (element, name) => element.classes.has(name),
				RemoveClass: (element, name) => element.classes.delete(name),
				AddClass: (element, name) => element.classes.add(name),
			},
			Attribute: {
				Set: (element, name, value) => element.attributes.set(name, value),
				Remove: (element, name) => element.attributes.delete(name),
			},
		},
	},
});

function fixture(scale = 5, value = 2) {
	const inputs = Array.from({ length: scale + 1 }, (_, index) => ({
		value: index,
		ariaChecked: null,
		attributes: new Map(),
		_checked: false,
		get checked() {
			return this._checked;
		},
		set checked(value) {
			if (value) for (const input of inputs) input._checked = false;
			this._checked = value;
		},
	}));
	const rating = new Rating.Rating('rating', {});
	rating.configs = { RatingScale: scale, RatingValue: value };
	rating.selfElement = { classes: new Set(), querySelectorAll: () => inputs };
	rating._setValue();
	return { rating, inputs };
}

function assertSelected(inputs, expected) {
	assert.deepEqual(
		inputs.filter((input) => input.checked).map((input) => input.value),
		[expected]
	);
	assert.deepEqual(
		inputs.filter((input) => input.ariaChecked === 'true').map((input) => input.value),
		[expected]
	);
	assert.deepEqual(
		inputs.filter((input) => input.attributes.has(marker)).map((input) => input.value),
		[expected]
	);
}

test('rating value changes keep only the current radio marked selected', () => {
	const { rating, inputs } = fixture();
	assertSelected(inputs, 2);
	for (const value of [4, 1, 0, 5, 2, 2]) {
		rating.configs.RatingValue = value;
		rating._setValue();
		assertSelected(inputs, value);
	}
});

test('half values and rounded values clear the old semantic selection', () => {
	const { rating, inputs } = fixture();
	for (const [value, expected] of [
		[2.5, 3],
		[4.8, 5],
		[1.2, 1],
		[0.5, 1],
		[0, 0],
	]) {
		rating.configs.RatingValue = value;
		rating._setValue();
		assertSelected(inputs, expected);
	}
});

test('a one-star scale keeps its existing selection behavior', () => {
	const { rating, inputs } = fixture(1, 0);
	assertSelected(inputs, 1);
	rating.configs.RatingValue = 1;
	rating._setValue();
	assertSelected(inputs, 1);
});
