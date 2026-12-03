// @ts-check
/**
 * Agent-facing documentation generated from the source of truth.
 *
 *   docs-ai/osui.components.json   one entry per pattern: lifecycle, API signatures, typed props with
 *                                  defaults and allowed values, events, CSS classes, CSS-API knobs, markup skeleton
 *   docs-ai/llms.txt               index + the gotchas an agent must know (≤ 1,500 tokens)
 *   docs-ai/llms-components.txt    one reference card per pattern (≤ 500 tokens each)
 *   docs-ai/llms-tokens.txt        framework theme roles (--color-*, --border-radius-*, …) and every --osui-* knob
 *   docs-ai/llms-patterns.txt      skeletons of the CSS-only components (Card, Section, Badge, layout, …)
 *   docs-ai/osui.blocks.json       one entry per public OML block (signature, crosswalk, recipes) — OML producers
 *   docs-ai/llms-blocks.txt        one card per block (≤ 250 tokens) with an OpenUI and a TSX recipe
 *   docs-ai/osui.enums.json        static entities block parameters take · docs-ai/osui.icons.json icon class names
 * Lines that only concern the browser runtime (lifecycle, markup) carry the [runtime-only] marker.
 *
 * Everything is derived from the same TypeScript, SCSS and story readers, so the docs cannot drift from the source.
 */
import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

import { privateFallbackKnob } from '../../lib/css-api-knob.mjs';
import { expectationsFor } from './expectations.mjs';
import { measureStory } from './markup.mjs';
import { insideDir } from './paths.mjs';
import { PRODUCERS_HEADING, RUNTIME_ONLY } from './producers.mjs';
import { classNamesOf } from './scss.mjs';
import {
	classifyName,
	GRAMMAR_HEADS,
	HUES,
	SHADES,
	SIDES,
	STEPS,
	stepValues,
	templateGroups,
	templateKey,
	synonymGroups,
	utilityFamilies,
} from './utilities.mjs';
import { countTokens } from './tokens.mjs';
import { getClassesInFiles, getEnums, getSourceFile } from './ts.mjs';
import { buildBlocksManifest, buildEnumsManifest, renderBlockCards } from './ai-docs-blocks.mjs';
import { buildIconsManifest } from './ai-docs-icons.mjs';
import { docsByRuntimeName, patternPage, renderPlatformSection } from './platform-docs.mjs';

/** Documentation pages by runtime name, built once. */
const DOCS_BY_NAME = docsByRuntimeName();

const MANIFEST_VERSION = '1';

/** Explicit, locale-independent string order. */
export const byCodePoint = (/** @type {string} */ a, /** @type {string} */ b) => (a < b ? -1 : Number(a > b));
/** DatePicker (18 props, 20 API functions) is the largest card and needs ~650 tokens with types kept and the [runtime-only] markers. */
export const CARD_TOKEN_BUDGET = 660;
const MARKUP_CAP = 1200;

/**
 * Abbreviate fully-qualified framework types for the text cards: an agent reads
 * `IAccordionItem`, not `OSFramework.OSUI.Patterns.AccordionItem.IAccordionItem`.
 * @param {string} type
 */
function shortType(type) {
	return type
		.replaceAll('string | Record<string, unknown>', 'string | object')
		.replaceAll('OSFramework.OSUI.GlobalCallbacks.', '')
		.replaceAll(/OSFramework\.OSUI\.Patterns\.\w+\./g, '')
		.replaceAll(/OSFramework\.OSUI\.(Patterns|Interface|Event\.\w+|Feature\.\w+)\./g, '')
		.replaceAll('OSFramework.OSUI.', '')
		.replaceAll('OutSystems.OSUI.', '')
		.replaceAll(/Providers\.OSUI\.\w+\.\w+\./g, '');
}

/** @param {import('./context.mjs').EvalContext} ctx */
function globalEnums(ctx) {
	const file = path.join(ctx.root, 'src', 'scripts', 'OSFramework', 'OSUI', 'GlobalEnum.ts');
	return getEnums(getSourceFile(ctx.program, file));
}

/**
 * Enum declarations visible to a pattern: its own `Enum.*` files (framework + provider) and `GlobalEnum`.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {string} scope `Enum` | `GlobalEnum`
 * @param {string} enumName
 */
function findEnum(ctx, pattern, scope, enumName) {
	const pool = scope === 'GlobalEnum' ? globalEnums(ctx) : expectationsFor(ctx, pattern).enums;
	return pool.find((e) => e.name === enumName) ?? null;
}

/**
 * Literal value of a source expression used as a default or allowed value.
 * `'x'` → `x`, `false` → false, `3` → 3, `Enum.IconType.Caret` → `Caret`, `GlobalEnum.Direction.Right` → `right`.
 * Unresolvable references return null.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {string|null} text
 * @returns {string|number|boolean|null}
 */
export function resolveEnumReference(ctx, pattern, text) {
	if (text === null || text === undefined) return null;
	const t = text.trim();
	if (t === 'undefined' || t === 'null' || t === '') return null;
	if (t === 'true') return true;
	if (t === 'false') return false;
	if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
	const quote = t[0];
	if ((quote === "'" || quote === '"' || quote === '`') && t.length >= 2 && t.endsWith(quote)) return t.slice(1, -1);
	const ref = parseEnumPath(t);
	if (!ref?.member) return null;
	const e = findEnum(ctx, pattern, ref.scope, ref.enumName);
	if (!e || !(ref.member in e.members)) return null;
	return e.members[ref.member];
}

/**
 * Split `…Enum.Name.Member` / `…GlobalEnum.Name` into its parts, or null when the text is not an
 * enum path. The scope is the last `Enum`/`GlobalEnum` segment; at most one member segment follows.
 * @param {string} text
 * @returns {{ scope: 'Enum'|'GlobalEnum', enumName: string, member: string|null }|null}
 */
function parseEnumPath(text) {
	const parts = text.trim().split('.');
	const scopeIndex = Math.max(parts.lastIndexOf('Enum'), parts.lastIndexOf('GlobalEnum'));
	if (scopeIndex < 0) return null;
	const rest = parts.slice(scopeIndex + 1);
	if (rest.length === 0 || rest.length > 2 || !rest.every((p) => /^[A-Z]\w*$/.test(p))) return null;
	return {
		scope: /** @type {'Enum'|'GlobalEnum'} */ (parts[scopeIndex]),
		enumName: rest[0],
		member: rest[1] ?? null,
	};
}

/**
 * All member values of the enum an expression belongs to (`Enum.IconType.Caret` → every IconType value).
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {string|null} text enum member reference or `Object.values(Enum.X)` operand
 * @returns {(string|number)[]|null}
 */
function enumValuesFor(ctx, pattern, text) {
	if (!text) return null;
	const ref = parseEnumPath(text);
	if (!ref) return null;
	const e = findEnum(ctx, pattern, ref.scope, ref.enumName);
	return e ? Object.values(e.members) : null;
}

/** @param {(string|number|boolean)[]} values */
const unionType = (values) => values.map((v) => (typeof v === 'string' ? `'${v}'` : String(v))).join(' | ');

/**
 * The JSON value of a default written as a literal in the source (`[]`, `0`, `false`, `'top'`), or undefined
 * for anything else: `undefined` itself and expressions such as `Helper.Dates.ServerFormat` have no JSON
 * value, and publishing their source text would document a string the runtime never uses.
 * @param {string} text
 * @returns {unknown}
 */
function jsonLiteral(text) {
	const source = text.trim();
	const quoted = source.length >= 2 && source.startsWith("'") && source.endsWith("'");
	try {
		return JSON.parse(quoted ? JSON.stringify(source.slice(1, -1)) : source);
	} catch {
		return undefined;
	}
}

/**
 * The default the docs publish for a prop: its enum member's value, else its JSON literal, else undefined
 * (no source default, or one with no JSON value).
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {{ defaultText: string|null }} prop
 * @returns {unknown}
 */
export function publishedDefault(ctx, pattern, prop) {
	if (prop.defaultText === null) return undefined;
	const resolved = resolveEnumReference(ctx, pattern, prop.defaultText);
	return resolved !== null ? resolved : jsonLiteral(prop.defaultText);
}

/**
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {import('./ts.mjs').ConfigProp} prop
 */
function describeProp(ctx, pattern, prop) {
	/** @type {{ type: string, default?: unknown, allowed?: (string|number)[], hint?: string, description?: string }} */
	const out = { type: prop.typeText ?? 'unknown' };
	const found = allowedValuesFor(ctx, pattern, prop);
	const { hint } = found;
	const allowed = found.allowed ?? enumReferenceUnion(ctx, pattern, prop);
	out.type = publicTypeText(prop, allowed);
	if (allowed) out.allowed = allowed;
	if (hint) out.hint = hint;
	const value = publishedDefault(ctx, pattern, prop);
	if (value !== undefined) out.default = value;
	if (prop.docText) out.description = prop.docText;
	return out;
}

/**
 * The values of a prop typed as a union of enum members (`GlobalEnum.Direction.LTR | GlobalEnum.Direction.RTL`),
 * or null when the type is anything else. The type names the values the prop accepts, so they are its allowed set.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {import('./ts.mjs').ConfigProp} prop
 * @returns {(string|number)[]|null}
 */
function enumReferenceUnion(ctx, pattern, prop) {
	if (!prop.typeText) return null;
	const values = prop.typeText.split(' | ').map((part) => resolveEnumReference(ctx, pattern, part));
	return values.every((v) => typeof v === 'string' || typeof v === 'number')
		? /** @type {(string|number)[]} */ (values)
		: null;
}

/**
 * Allowed values of a `validateInRange` prop: the explicit list, an `Object.values(Enum)` operand, or a
 * single enum reference expanded to its enum; the default is always accepted.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {import('./ts.mjs').ConfigProp} prop
 * @returns {(string|number)[]|null}
 */
function inRangeValues(ctx, pattern, prop) {
	/** @type {(string|number)[]|null} */
	let allowed = null;
	if (prop.allowed.length) {
		const resolved = prop.allowed.map((a) => resolveEnumReference(ctx, pattern, a));
		if (resolved.every((v) => v !== null)) allowed = /** @type {(string|number)[]} */ (resolved);
	} else if (prop.allowedFrom) {
		allowed = enumValuesFor(ctx, pattern, prop.allowedFrom);
	}
	if (!allowed && prop.allowed.length === 1) allowed = enumValuesFor(ctx, pattern, prop.allowed[0]);
	const def = resolveEnumReference(ctx, pattern, prop.defaultText);
	if (allowed && def !== null && typeof def !== 'boolean' && !allowed.includes(def)) return [def, ...allowed];
	return allowed;
}

/**
 * Allowed values and, when the source does not constrain a string, a hint.
 *
 * A string prop defaulted to a *pattern-local* enum member (Enum.IconType.Caret) is constrained to
 * that enum. A GlobalEnum default (GlobalEnum.Direction.Right) is only a hint: the shared enum is a
 * superset of what the pattern handles and the source does not validate the value, so no allowed
 * list is fabricated — the gap is reported as-is.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {import('./ts.mjs').ConfigProp} prop
 * @returns {{ allowed: (string|number)[]|null, hint?: string }}
 */
function allowedValuesFor(ctx, pattern, prop) {
	if (prop.validated === 'inRange') {
		const allowed = inRangeValues(ctx, pattern, prop);
		if (allowed) return { allowed };
	}
	if (prop.kind === 'enum' && prop.typeText) return { allowed: enumValuesFor(ctx, pattern, `${prop.typeText}.X`) };
	const enumDefault = prop.kind === 'string' ? parseEnumPath(prop.defaultText ?? '') : null;
	if (!enumDefault?.member) return { allowed: null };
	// Enum.Defaults is a bag of unrelated default values (Notification: 'top' and '370px'), not a value set.
	if (enumDefault.scope === 'Enum' && enumDefault.enumName !== 'Defaults') {
		return { allowed: enumValuesFor(ctx, pattern, prop.defaultText) };
	}
	return {
		allowed: null,
		hint: `default from ${enumDefault.scope}.${enumDefault.enumName}; not validated — any string is accepted`,
	};
}

/**
 * Type text shown to agents for a prop.
 * @param {import('./ts.mjs').ConfigProp} prop
 * @param {(string|number)[]|null} allowed
 */
function publicTypeText(prop, allowed) {
	if (allowed) return unionType(allowed);
	switch (prop.kind) {
		case 'boolean':
		case 'number':
		case 'string':
			return prop.kind;
		case 'enum':
			return prop.typeText ?? 'enum';
		case 'any':
		case 'unknown':
		case 'untyped':
			return 'unknown';
		default:
			return prop.typeText ?? prop.kind;
	}
}

/**
 * Whitespace-collapsed story skeleton without demo styling or interpolation leftovers.
 * @param {string|null} html
 */
function cleanMarkup(html) {
	if (!html) return '';
	let out = html
		.replaceAll(/\s+/g, ' ')
		.replaceAll(/ style="[^"]*"/g, '')
		.replaceAll(/\$\{[^}]*\}/g, '')
		.replaceAll(' class=""', '')
		.replaceAll('> <', '><')
		.trim();
	if (out.length > MARKUP_CAP) out = `${out.slice(0, MARKUP_CAP)}…`;
	return out;
}

/**
 * `--osui-*` custom properties declared by a compiled stylesheet, in declaration order. A private copy
 * `--_osui-x: var(--osui-x, <default>)` names its public knob `--osui-x` (see scripts/lib/css-api-knob.mjs).
 * Read by declaration, not by line: Sass keeps the line breaks of a custom property value.
 * @param {string|null} css
 */
function knobsOf(css) {
	if (!css) return [];
	/** @type {Set<string>} */
	const knobs = new Set();
	postcss.parse(css).walkDecls((decl) => {
		const knob = privateFallbackKnob(`${decl.prop}: ${decl.value}`);
		if (knob) knobs.add(knob.name);
		else if (decl.prop.startsWith('--osui-')) knobs.add(decl.prop);
	});
	return [...knobs];
}

/**
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 */
function lifecycleOf(ctx, pattern) {
	const names = new Set(expectationsFor(ctx, pattern).api);
	const classes = getClassesInFiles(ctx.program, pattern.classFiles);
	const isChild = classes.some((c) => c.chain.includes('AbstractChild'));
	const isParent = classes.some((c) => c.chain.includes('AbstractParent'));
	const steps = [];
	if (names.has('Create')) steps.push('Create(id, configs)');
	if (names.has('RegisterCallback')) steps.push('RegisterCallback(id, eventName, callback)');
	if (names.has('Initialize')) steps.push('Initialize(id)');
	steps.push('… runtime calls (ChangeProperty, actions) …');
	if (names.has('Dispose')) steps.push('Dispose(id)');
	let text = steps.join(' → ');
	if (isChild) text += ' · child pattern: Create after its parent, Initialize after the parent, Dispose before it';
	if (isParent) text += ' · parent pattern: Create before its children, Initialize before them, Dispose after them';
	return text;
}

/** Callback-typed fields (GlobalCallbacks.*, OSGeneric) are set by the runtime, never passed in the configs. */
const INTERNAL_CALLBACK = /Callbacks|Generic/;

/**
 * PascalCase config fields that are not inputs: the runtime overwrites them (CalendarMode from the Create mode,
 * ElementId from the pattern element, Disable from DisabledDays, the MonthPicker ServerDateFormat from the
 * platform format) or never reads them (the TimePicker ServerDateFormat). Every input is required in the types
 * and schemas, so listing these would force callers to pass values the pattern ignores.
 */
const NOT_INPUTS = {
	DatePicker: ['CalendarMode', 'Disable'],
	Dropdown: ['ElementId'],
	MonthPicker: ['ServerDateFormat'],
	TimePicker: ['ServerDateFormat'],
};

/**
 * Whether a config class field is an input of the configs JSON. Platform inputs are PascalCase and serializable:
 * functions, internal callbacks and lower-case public fields (rangeSliderMode, …) are provider internals, and
 * NOT_INPUTS lists the PascalCase fields the runtime sets itself. One filter for the manifest, the JSON Schemas,
 * the cards and PatternTypes.ts, so they document the same inputs.
 * @param {import('./ts.mjs').ConfigProp} prop
 * @param {string} patternName
 */
export function isPublicInput(prop, patternName) {
	const runtimeSet = NOT_INPUTS[/** @type {keyof typeof NOT_INPUTS} */ (patternName)] ?? [];
	return (
		prop.kind !== 'function' &&
		!INTERNAL_CALLBACK.test(prop.typeText ?? '') &&
		/^[A-Z]/.test(prop.name) &&
		!runtimeSet.includes(prop.name)
	);
}

/**
 * Build the component manifest.
 * @param {import('./context.mjs').EvalContext} ctx
 */
export function buildManifest(ctx) {
	/** @type {Record<string, any>} */
	const components = {};
	for (const p of ctx.inventory.patterns) {
		const e = expectationsFor(ctx, p);
		/** @type {Record<string, any>} */
		const props = {};
		const inputs = [...e.props].filter((prop) => isPublicInput(prop, p.name));
		for (const prop of inputs.toSorted((a, b) => a.name.localeCompare(b.name)))
			props[prop.name] = describeProp(ctx, p, prop);
		const api = e.apiFunctions.map((f) => ({
			name: f.name,
			params: f.params.map((x) => ({ name: x.name, type: x.type ?? 'unknown' })),
			returns: f.returnType ?? 'void',
			description: f.jsDoc?.description ?? '',
		}));
		const cssApi = [...new Set(p.scssFiles.flatMap((f) => knobsOf(ctx.compiledCss(f).css)))];
		const markup = p.storyFile ? cleanMarkup(measureStory(ctx.readText(p.storyFile)).html) : '';
		components[p.name] = {
			name: p.name,
			kind: 'pattern',
			providers: p.providerDirs.map((d) => path.basename(d)),
			lifecycle: lifecycleOf(ctx, p),
			api,
			props,
			events: e.events,
			cssClasses: e.cssClassMap,
			cssApi,
			markup,
			usage: usageOf(ctx, p, props, e.apiFunctions),
			schema: `schema/configs/${p.name}.schema.json`,
			docs: (DOCS_BY_NAME.get(p.name) ?? []).map(patternPage),
			story: p.storyFile ? ctx.rel(p.storyFile) : null,
			scss: p.scssFiles.map((f) => ctx.rel(f)),
			files: p.contractFiles.map((f) => ctx.rel(f)),
		};
	}
	return {
		$schema: './schema/osui.components.schema.json',
		version: MANIFEST_VERSION,
		source: 'scripts/docs-ai-generator/generate-ai-docs.mjs',
		components,
	};
}

/**
 * The value an example passes for a Create argument that selects an implementation, as an enum member of the
 * pattern, resolved from the source so it cannot drift. Only arguments whose enum has several members are
 * listed (a one-member enum, such as most providers, is used as is); each pair is one the factory accepts.
 */
const EXAMPLE_ARGUMENTS = {
	DatePicker: { mode: 'Enum.Mode.Single' },
	Dropdown: { mode: 'Enum.Mode.Search', provider: 'Enum.Provider.VirtualSelect' },
	Progress: { type: 'Enum.ProgressTypes.Bar' },
	RangeSlider: { mode: 'Enum.Mode.Single' },
};

/** The enum that holds the values of a Create selector argument. */
const SELECTOR_ENUMS = { mode: 'Mode', provider: 'Provider', type: 'ProgressTypes' };

/**
 * The value an example passes for one Create argument other than the id and the configs.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {string} param
 * @returns {string}
 */
function exampleArgument(ctx, pattern, param) {
	const listed = EXAMPLE_ARGUMENTS[/** @type {keyof typeof EXAMPLE_ARGUMENTS} */ (pattern.name)];
	const reference = listed?.[/** @type {never} */ (param)];
	if (reference) {
		const value = resolveEnumReference(ctx, pattern, reference);
		if (typeof value === 'string') return value;
		throw new Error(`${pattern.name}: example argument ${param} = ${reference} does not resolve`);
	}
	const enumName = SELECTOR_ENUMS[/** @type {keyof typeof SELECTOR_ENUMS} */ (param)];
	const members = enumName ? Object.values(findEnum(ctx, pattern, 'Enum', enumName)?.members ?? {}) : [];
	if (members.length === 1 && typeof members[0] === 'string') return members[0];
	throw new Error(`${pattern.name}: no example value for the Create argument ${param}; list it in EXAMPLE_ARGUMENTS`);
}

/**
 * Example values for inputs whose neutral value (0, '') would make the example meaningless or throw: a slider
 * whose range is 0..0, a rating or gallery with no items, a progress bar with no thickness.
 */
const EXAMPLE_CONFIGS = {
	Gallery: { ItemsGap: 'base', RowItemsDesktop: 3, RowItemsPhone: 1, RowItemsTablet: 2 },
	Progress: { Thickness: 4 },
	RangeSlider: { MaxValue: 100 },
	Rating: { RatingScale: 5 },
};

/**
 * The value an example passes for an input with no default: the first allowed value, else the neutral value
 * of its type (what the platform sends for an unset input). Throws for a type with no neutral value, so a new
 * one is given an EXAMPLE_CONFIGS entry instead of an invented value.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {string} name
 * @param {any} d manifest prop
 * @returns {unknown}
 */
function neutralValue(ctx, pattern, name, d) {
	if (Array.isArray(d.allowed) && d.allowed.length) return d.allowed[0];
	const type = String(d.type ?? '');
	if (type === 'boolean') return false;
	if (type === 'number') return 0;
	if (type === 'string' || type.startsWith('string |')) return '';
	if (/\[\]$|^Array</.test(type)) return [];
	if (type === 'MonthYear') return { Month: '', Year: -1 };
	const union = quotedUnionMembers(type);
	if (union) return union[0];
	const member = resolveEnumReference(ctx, pattern, type.split(' | ')[0]);
	if (member !== null) return member;
	throw new Error(`${pattern.name}: no example value for the ${name} input (${type}); list it in EXAMPLE_CONFIGS`);
}

/**
 * The canonical call shape of a pattern: a configs example with every input, since an omitted one is not
 * defaulted (its default, else an EXAMPLE_CONFIGS value, else its neutral value), and the Create → Initialize
 * calls. Create is written from its parsed signature, so selector arguments (mode, provider, type) sit where
 * the API takes them.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').Pattern} pattern
 * @param {Record<string, any>} props manifest props
 * @param {import('./ts.mjs').ExportedFunction[]} apiFunctions
 */
function usageOf(ctx, pattern, props, apiFunctions) {
	const name = pattern.name;
	/** @type {Record<string, unknown>} */
	const configs = {};
	/** @type {Record<string, unknown>} */
	const examples = EXAMPLE_CONFIGS[/** @type {keyof typeof EXAMPLE_CONFIGS} */ (name)] ?? {};
	for (const [k, d] of Object.entries(props)) {
		if (d.default !== undefined) configs[k] = d.default;
		else if (k in examples) configs[k] = examples[k];
		else configs[k] = neutralValue(ctx, pattern, k, d);
	}
	configs.ExtendedClass = '';
	const id = `${name.charAt(0).toLowerCase()}${name.slice(1)}1`;
	const create = apiFunctions.find((f) => f.name === 'Create');
	if (!create) throw new Error(`${name}API has no Create function`);
	const args = create.params.map((param, index) => {
		if (index === 0) return JSON.stringify(id);
		if (param.name === 'configs') return JSON.stringify(JSON.stringify(configs));
		return JSON.stringify(exampleArgument(ctx, pattern, param.name));
	});
	return {
		configs,
		create: `OutSystems.OSUI.Patterns.${name}API.Create(${args.join(', ')})`,
		initialize: `OutSystems.OSUI.Patterns.${name}API.Initialize("${id}")`,
	};
}

/**
 * The members of a union of quoted literals (`'a' | 'b'`), or null when the type is not one. A substring
 * test per member, so no backtracking on a long type string.
 * @param {string} type
 * @returns {string[]|null}
 */
export function quotedUnionMembers(type) {
	const parts = type.split(' | ');
	if (parts.length < 2) return null;
	const isQuoted = (/** @type {string} */ p) =>
		p.length >= 2 && p.startsWith("'") && p.endsWith("'") && !p.slice(1, -1).includes("'");
	return parts.every(isQuoted) ? parts.map((p) => p.slice(1, -1)) : null;
}

/**
 * The shape of `MonthYear` (src/scripts/Global.d.ts): Month is a month name, or '' when unset; Year is a
 * number, below 1900 when unset. A test pins it to the declaration.
 */
const MONTH_YEAR_SCHEMA = {
	type: 'object',
	properties: { Month: { type: 'string' }, Year: { type: 'number' } },
	required: ['Month', 'Year'],
	additionalProperties: false,
};

/** JSON types of the primitive members a source type may be a union of; a Date reaches the JSON as a string. */
const JSON_PRIMITIVES = { string: 'string', number: 'number', boolean: 'boolean', Date: 'string' };

/**
 * The JSON `type` of a union of primitives (`string | number`, `string | Date`), or null when any member is not one.
 * @param {string} type
 * @returns {string|string[]|null}
 */
function primitiveUnionType(type) {
	const parts = type.split(' | ').map((p) => p.trim());
	if (!parts.every((p) => p in JSON_PRIMITIVES)) return null;
	const types = [...new Set(parts.map((p) => JSON_PRIMITIVES[/** @type {keyof typeof JSON_PRIMITIVES} */ (p)]))];
	return types.length === 1 ? types[0] : types;
}

/**
 * JSON Schema of one manifest prop: a primitive, an enum, an array, a union of primitives or the MonthYear
 * object. Only a type this does not know stays open and is described (and a test lists none).
 * @param {any} d
 */
function schemaPropOf(d) {
	const type = String(d.type ?? '');
	const union = quotedUnionMembers(type);
	const primitives = primitiveUnionType(type);
	/** @type {Record<string, unknown>} */
	const out = {};
	if (d.description) out.description = d.description;
	if (d.default !== undefined) out.default = d.default;
	if (Array.isArray(d.allowed) && d.allowed.length) out.enum = d.allowed;
	else if (primitives) out.type = primitives;
	else if (type === 'MonthYear') Object.assign(out, MONTH_YEAR_SCHEMA);
	else if (/\[\]$|^Array</.test(type)) out.type = 'array';
	else if (union) out.enum = union;
	else {
		// out.description is d.description when present
		const prefix = d.description ? `${d.description} ` : '';
		out.description = `${prefix}(source type: ${d.type})`;
	}
	return out;
}

/**
 * JSON Schema of a pattern's `configs` string once parsed: one property per config prop with its type,
 * allowed values, default and description, plus `ExtendedClass`. Lets an agent validate before `Create`.
 * @param {any} c manifest component
 */
export function configSchemaOf(c) {
	/** @type {Record<string, unknown>} */
	const properties = {};
	for (const [name, d] of Object.entries(c.props)) properties[name] = schemaPropOf(d);
	properties.ExtendedClass = {
		type: 'string',
		default: '',
		description: 'CSS classes added to the pattern root; always present, empty by default.',
	};
	return {
		$schema: 'https://json-schema.org/draft/2020-12/schema',
		$id: `https://github.com/OutSystems/outsystems-ui/docs-ai/schema/configs/${c.name}.schema.json`,
		title: `${c.name} configs`,
		description: `The configs JSON string of OutSystems.OSUI.Patterns.${c.name}API.Create, parsed. Every property is required, as the platform always sends them all: an omitted one is not defaulted and stays undefined at runtime. A default is the value an invalid one falls back to. Generated by scripts/docs-ai-generator/generate-ai-docs.mjs.`,
		type: 'object',
		properties,
		required: Object.keys(properties),
		additionalProperties: false,
	};
}

/** Progressive compaction stages tried until a card fits the token budget. */
const CARD_STAGES = [
	{},
	{ markupChars: 300 },
	{ markupChars: 300, withCssApi: false },
	{ markupChars: 0, withCssApi: false },
	{ markupChars: 0, withCssApi: false, maxClasses: 10 },
	{ markupChars: 0, withCssApi: false, maxClasses: 6, withDescriptions: false },
];

/**
 * @param {any} c manifest component
 * @param {boolean} withDescriptions
 */
function renderCardProps(c, withDescriptions) {
	const props = Object.entries(c.props);
	if (props.length === 0) return ['Props: none besides ExtendedClass'];
	const lines = ['Props (configs JSON, always include "ExtendedClass": ""):'];
	for (const [name, d] of props) {
		let line = `- ${name}: ${d.type}`;
		if (d.default !== undefined) line += ` = ${JSON.stringify(d.default)}`;
		if (d.hint) line += ` (${d.hint})`;
		if (withDescriptions && d.description) line += ` — ${d.description}`;
		lines.push(line);
	}
	return lines;
}

/** @param {any} c */
function renderCardApi(c) {
	const lines = [`API (OutSystems.OSUI.Patterns.${c.name}API):`];
	for (const a of c.api) {
		const params = a.params.map((/** @type {any} */ p) => `${p.name}: ${shortType(p.type)}`).join(', ');
		const returns = shortType(a.returns);
		lines.push(`- ${a.name}(${params}): ${returns}`);
	}
	return lines;
}

/**
 * @param {any} c
 * @param {number} maxClasses
 */
function renderCardClasses(c, maxClasses) {
	const classes = Object.values(c.cssClasses);
	if (classes.length === 0) return [];
	const shown = classes.slice(0, maxClasses);
	const more = classes.length - shown.length;
	const suffix = more > 0 ? ` (+${more} more in osui.components.json)` : '';
	return [`CSS classes: ${shown.join(' ')}${suffix}`];
}

/**
 * @param {any} c
 * @param {number} markupChars
 */
function renderCardMarkup(c, markupChars) {
	if (!c.markup || markupChars <= 0) return [];
	const m = c.markup.length > markupChars ? `${c.markup.slice(0, markupChars)}…` : c.markup;
	return [`${RUNTIME_ONLY} Markup skeleton (from ${c.story}): ${m}`];
}

/** @param {any} c */
function renderCard(c, { markupChars = 600, withCssApi = true, maxClasses = Infinity, withDescriptions = true } = {}) {
	const lines = [
		`## ${c.name}`,
		`${RUNTIME_ONLY} Lifecycle: ${c.lifecycle}`,
		...renderCardProps(c, withDescriptions),
	];
	if (c.events.length) lines.push(`Events (RegisterCallback eventName): ${c.events.join(', ')}`);
	lines.push(...renderCardApi(c), ...renderCardClasses(c, maxClasses));
	if (withCssApi && c.cssApi.length) lines.push(`CSS API: ${c.cssApi.join(' ')}`);
	if (c.schema) lines.push(`Configs schema: ${c.schema}`);
	const docSlugs = DOCS_BY_NAME.get(c.name);
	if (docSlugs?.length) lines.push(`Docs: ${docSlugs.join(' · ')}`);
	lines.push(...renderCardMarkup(c, markupChars));
	return lines.join('\n');
}

/**
 * One reference card per pattern, each fitted to the token budget.
 * @param {ReturnType<typeof buildManifest>} manifest
 */
export function renderComponentCards(manifest) {
	const cards = Object.values(manifest.components).map((c) => {
		for (const opts of CARD_STAGES) {
			const card = renderCard(c, opts);
			if (countTokens(card) <= CARD_TOKEN_BUDGET) return card;
		}
		return renderCard(c, CARD_STAGES.at(-1));
	});
	return `# OutSystems UI — component reference cards\n\nOne card per pattern. Signatures, props, defaults and allowed values are generated from the TypeScript source; markup skeletons come from the Storybook stories that drive the compiled bundle exactly as the platform does.\n\n${cards.join('\n\n')}\n`;
}

/**
 * llms.txt — index, producer routes and gotchas.
 * @param {ReturnType<typeof buildManifest>} manifest
 * @param {{ blocks: Record<string, unknown> }|null} [blocks] the blocks manifest, to count the block cards
 */
export function renderIndex(manifest, blocks = null) {
	const names = Object.keys(manifest.components);
	const rows = names.map((n) => {
		const c = manifest.components[n];
		return `- ${n}: ${Object.keys(c.props).length} props, ${c.events.length} events, ${c.api.length} API functions`;
	});
	const blockCount = blocks ? Object.keys(blocks.blocks).length : 0;
	const blockNote = blockCount ? ` — ${blockCount} blocks` : '';
	return `# OutSystems UI (llms.txt)

> Browser-side TypeScript behaviours + SCSS for the OutSystems UI patterns (O11 Reactive/Mobile and ODC). The build emits one AMD bundle and one CSS bundle per platform (\`dist/<O11|ODC>.OutSystemsUI.{js,css}\`). Patterns are driven through the global namespace \`OutSystems.OSUI.Patterns.<Name>API\`; third-party providers (Flatpickr, Splide, noUiSlider, VirtualSelect, Floating UI) are loaded by the host app as window globals.

${SINGLE_THEME_SCOPE}

## Components (${names.length})
${rows.join('\n')}

${PRODUCERS_HEADING}
- OML producers (Model bridge dialects, Service Studio): compose blocks from llms-blocks.txt${blockNote}; never emit a pattern's markup or Create/Initialize calls. Styling inputs: llms-utilities.txt, llms-tokens.txt, osui.enums.json, osui.icons.json.
- Runtime producers (standalone pages, Storybook): read llms-components.txt; ${RUNTIME_ONLY} lines are yours alone.

## Read next
- llms-blocks.txt — per-block card with OpenUI/TSX recipes (osui.blocks.json: same data; osui.enums.json: enum values; osui.icons.json: icon names)
- llms-components.txt — per-pattern card: lifecycle, typed props with defaults/allowed values, events, API signatures, CSS classes, CSS API knobs, markup skeleton
- llms-tokens.txt — framework theme roles (--color-*, --border-radius-*) and every --osui-* component knob; legacy aliases are marked
- llms-utilities.txt — the utility grammar (<property>[-<side>][-<value>], the size scale, colour hues and shades) and every family as template rows with their declarations
- osui.utilities.json — every utility class with its declarations, variants and tokens, machine-readable (schema/osui.utilities.schema.json)
- llms-patterns.txt — CSS-only components (markup skeleton, knobs), layout partials (host-styled: never generate their markup) and helper classes, one group per kind
- osui.components.json — the same data, machine-readable (schema/osui.components.schema.json), plus a usage example per pattern (Create with every default, Initialize)
- schema/configs/<Name>.schema.json — JSON Schema of each pattern's configs string, to validate before Create
- llms-platform.txt — ODC platform concepts (screens, blocks, themes, accessibility) and the pattern catalogue, with documentation links; a card's \`Docs:\` slug is a pattern page there

## Gotchas (read before generating)
1. ${RUNTIME_ONLY} A pattern root element needs \`name="<id>"\`; the runtime resolves it with \`getElementsByName\`. It must sit inside an element with \`[data-block]\` whose \`id\` becomes the pattern's \`widgetId\` (callbacks receive that id first).
2. ${RUNTIME_ONLY} Lifecycle: \`Create(id, configsJson)\` → \`RegisterCallback\` → \`Initialize(id)\`. Parents before children on Create/Initialize; children before parents on Dispose.
3. ${RUNTIME_ONLY} \`configs\` is a JSON *string* from the platform; a TypeScript caller may pass the typed \`Configs\` object instead (\`OutSystems.OSUI.Patterns.<Name>API.Configs\`). Always include \`"ExtendedClass": ""\`; invalid values fall back to defaults silently.
4. ${RUNTIME_ONLY} Every runtime API function returns a JSON string envelope \`{ code, isSuccess, message, value? }\`; only \`Create\` throws (duplicate id).
5. Styling is token-based: override CSS custom properties (\`--color-primary\`, \`--border-radius-default\`, \`--osui-card-padding\`), never component rules. Dark mode = class \`os-dark-theme\` on \`<html>\`.
6. Responsiveness is class-driven: the runtime sets \`phone\`, \`tablet\` or \`desktop\` (and \`landscape\`/\`portrait\`) on \`<body>\`; write \`.phone .card { … }\` rather than media queries.
7. Utility classes follow \`<property>[-<side>][-<value>]\` in long form (\`margin-top-base\`, \`display-flex\`, \`justify-content-space-between\`); Tailwind-style short names do not exist.
8. Logical CSS properties are the default (\`padding-inline-start\`, not \`padding-left\`); RTL is handled by the framework.
9. ${RUNTIME_ONLY} Load one card from llms-components.txt per pattern you use (about 450 tokens each). Never load the compiled typings (dist/*.d.ts, about 53k tokens): the cards carry the same contract with defaults, allowed values and markup.
`;
}

/**
 * Classic-compatible aliases in the theme layer. They predate the token migration and survive
 * for three runtime readers only (`GetColorValueFromColorType`, `GetBorderRadiusValueFromShapeType`,
 * Gallery `ItemsGap`); no component SCSS reads them.
 */
const LEGACY_ALIAS = /^--(color-neutral(-\d+)?|color-<color>|space-<type>|border-radius-(none|soft|rounded))$/;

/** Absolute, because the guide lives in the repository and is not copied to the documentation site. */
const THEME_MIGRATION_GUIDE_URL = 'https://github.com/OutSystems/outsystems-ui/blob/dev/THEME-MIGRATION-GUIDE.md';

const SINGLE_THEME_SCOPE = `Scope: a single token-based theme (light, plus generated dark mode: class os-dark-theme on <html>). classic-theme/ is a pre-migration snapshot for Storybook comparison, not a target for generated code; to migrate an app's classic custom CSS, read ${THEME_MIGRATION_GUIDE_URL}.`;

/**
 * Theme-layer custom properties declared in `_root.scss`: literal declarations (`--color-text: …`) and
 * `@each`-generated families (`--color-#{$color}: …` → `--color-<color>`), in source order.
 * @param {string} rootScss
 */
function themeRolesOf(rootScss) {
	/** @type {Set<string>} */
	const roles = new Set();
	/** @type {Set<string>} */
	const generated = new Set();
	for (const line of rootScss.split('\n')) {
		const t = line.trim();
		if (!t.startsWith('--')) continue;
		const colon = t.indexOf(':');
		if (colon < 0) continue;
		const name = t.slice(0, colon).trim();
		const interp = name.indexOf('#{$');
		if (interp < 0) {
			roles.add(name);
			continue;
		}
		const close = name.indexOf('}', interp);
		if (close < 0) continue;
		const variable = name.slice(interp + '#{$'.length, close);
		generated.add(`${name.slice(0, interp)}<${variable}>`);
	}
	return { roles: [...roles], generated: [...generated] };
}

/**
 * llms-tokens.txt — theme roles and component knobs.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {ReturnType<typeof buildManifest>} manifest
 */
export function renderTokens(ctx, manifest) {
	const rootScss = ctx.readText(path.join(ctx.root, 'src', 'scss', '01-foundations', '_root.scss'));
	const { roles, generated } = themeRolesOf(rootScss);
	const legacyNote =
		' — legacy alias kept for GetColorValueFromColorType / GetBorderRadiusValueFromShapeType / Gallery ItemsGap; prefer --osui-* knobs or --token-*';
	const roleLine = (/** @type {string} */ r, /** @type {string} */ suffix = '') =>
		`- ${r}${suffix}${LEGACY_ALIAS.test(r) ? legacyNote : ''}`;
	const lines = [
		'# OutSystems UI — theming surface',
		'',
		SINGLE_THEME_SCOPE,
		'',
		'Read chain: property → var(--osui-{component}-{prop}) → var(--{role}) → $token-* → var(--token-*, fallback).',
		'Override variables only. App/theme: set roles or --token-* at :root (dark: class os-dark-theme on <html>). Instance: set an --osui-* knob inline or in a class.',
		'',
		'## Framework theme roles (src/scss/01-foundations/_root.scss)',
		...roles.map((r) => roleLine(r)),
		...generated.map((g) => roleLine(g, ' (generated per family)')),
		'',
		'## Component CSS API knobs (--osui-*)',
	];
	for (const c of Object.values(manifest.components)) {
		if (c.cssApi.length) lines.push(`- ${c.name}: ${c.cssApi.join(' ')}`);
	}
	for (const c of ctx.inventory.cssComponents) {
		if (c.kind === 'utility') continue; // helper classes and utility families expose no knobs
		const knobs = knobsOf(ctx.compiledCss(c.scssFile).css);
		if (knobs.length) lines.push(`- ${c.name}: ${knobs.join(' ')}`);
	}
	return `${lines.join('\n')}\n`;
}

/** The three groups of llms-patterns.txt, by kind, with what an agent may do with each. */
const CSS_GROUPS = [
	{
		kind: 'component',
		title: 'Components',
		intro: 'CSS-only components: no TypeScript behaviour. Emit the markup and classes below and the compiled stylesheet does the rest. Skeletons come from the Storybook stories; `--osui-*` knobs are the per-instance overrides. A component marked **host-styled** is a layer another pattern creates (a balloon): adjust it through its knobs only.',
	},
	{
		kind: 'layout',
		title: 'Layout partials (host-styled)',
		intro: 'They style markup that something else emits: the app template Layout and Menu blocks, the Login common screen or the platform runtime. Never generate that markup: place content in the host placeholders and adjust the look through the knobs listed.',
	},
	{
		kind: 'utility',
		title: 'Helper classes',
		intro: 'Single-purpose classes applied to any element: no anatomy, no knobs, nothing to generate but the class itself. The utility families (spacing, display, colours, typography, …) are in llms-utilities.txt.',
	},
];

/**
 * One entry of llms-patterns.txt: a host-styled note, a skeleton from the story, or the helper's classes.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {import('./inventory.mjs').CssComponent} c
 * @param {Set<string>} seenStories stories already rendered (sub-components share their parent's)
 * @returns {string[]} lines, empty when the component has nothing to show
 */
function cssComponentEntry(ctx, c, seenStories) {
	const css = ctx.compiledCss(c.scssFile).css ?? '';
	const knobs = knobsOf(css);
	const docs = DOCS_BY_NAME.get(c.name);
	const knobLine = [...(knobs.length ? [`CSS API: ${knobs.join(' ')}`] : []), ...(docs ? [`Docs: ${docs.join(' · ')}`] : [])];
	const heading = `### ${c.name} (${ctx.rel(c.scssFile)})`;
	if (c.kind === 'utility') {
		const classes = classNamesOf(css).slice(0, 12);
		return [heading, `Classes: ${classes.join(' ')}`, ...knobLine, ''];
	}
	if (c.host) {
		return [
			`${heading} — host-styled`,
			`Markup emitted by: ${c.host.host}. ${c.host.reason}. Do not generate this markup.`,
			...knobLine,
			'',
		];
	}
	if (c.kind === 'layout') {
		// a layout partial without a declared host: its classes are applied to the template's containers
		const classes = classNamesOf(css).slice(0, 12);
		return [
			heading,
			`Layout classes applied to the app template's containers: ${classes.join(' ')}`,
			...knobLine,
			'',
		];
	}
	if (!c.storyFile || seenStories.has(c.storyFile)) return [];
	seenStories.add(c.storyFile);
	const m = measureStory(ctx.readText(c.storyFile));
	if (!m.html) return [];
	const skeleton = cleanMarkup(m.html).slice(0, 700);
	return [heading, `${RUNTIME_ONLY} Skeleton (from ${ctx.rel(c.storyFile)}): ${skeleton}`, ...knobLine, ''];
}

/**
 * llms-patterns.txt — the CSS-only components by kind: components (skeleton and knobs), layout
 * partials (host-styled, never generated) and helper classes (class names only).
 * @param {import('./context.mjs').EvalContext} ctx
 */
export function renderCssComponents(ctx) {
	const lines = [
		'# OutSystems UI — CSS-only components, layout partials and helper classes',
		'',
		'Three kinds of styles without TypeScript behaviour, each with a different contract. Read the group intro before using its entries.',
		'',
	];
	/** @type {Set<string>} */
	const seen = new Set();
	// the utility families of 05-useful are documented in llms-utilities.txt, not here
	const components = ctx.inventory.cssComponents.filter((c) => c.source !== 'useful');
	for (const group of CSS_GROUPS) {
		lines.push(`## ${group.title}`, '', group.intro, '');
		for (const c of components.filter((x) => x.kind === group.kind)) lines.push(...cssComponentEntry(ctx, c, seen));
	}
	return `${lines.join('\n')}\n`;
}

/**
 * A whole value of the form `var(--name)` or `var(--name, fallback)`, split without a regular
 * expression: the token name and the fallback text (null without one); null when the value is anything
 * else. The fallback may itself be a `var(…)` chain.
 * @param {string} value
 * @returns {{ token: string, fallback: string|null }|null}
 */
export function parseVarChain(value) {
	const v = value.trim();
	if (!v.startsWith('var(') || !v.endsWith(')')) return null;
	const inner = v.slice(4, -1);
	const comma = inner.indexOf(',');
	const token = (comma === -1 ? inner : inner.slice(0, comma)).trim();
	if (!/^--[\w-]+$/.test(token)) return null;
	// the closing parenthesis must be the one that ends the outer var(): the fallback is balanced
	let depth = 0;
	for (const ch of inner) {
		if (ch === '(') depth++;
		else if (ch === ')') {
			depth--;
			if (depth < 0) return null;
		}
	}
	if (depth !== 0) return null;
	const fallback = comma === -1 ? null : inner.slice(comma + 1).trim();
	return { token, fallback: fallback || null };
}

/**
 * A CSS value for a text row: a token chain shows the token it reads and the literal it falls back to
 * (`var(--token-border-radius-0, var(--token-scale-0, 0px))` → `--token-border-radius-0 (0px)`); any
 * other long value is cut. The full value is in osui.utilities.json.
 * @param {string} value
 */
function shortValue(value) {
	const chain = parseVarChain(value);
	if (chain) {
		let fallback = chain.fallback;
		for (
			let inner = fallback ? parseVarChain(fallback) : null;
			inner;
			inner = fallback ? parseVarChain(fallback) : null
		) {
			fallback = inner.fallback;
		}
		return fallback ? `${chain.token} (${fallback})` : chain.token;
	}
	return value.length > 64 ? `${value.slice(0, 61)}…` : value;
}

const MAX_DECLS = 4;

/** `prop: value; prop: value`, capped. @param {import('./utilities.mjs').Declaration[]} decls */
function declText(decls) {
	const shown = decls
		.slice(0, MAX_DECLS)
		.map((d) => `${d.prop}: ${shortValue(d.value)}${d.important ? ' !important' : ''}`);
	const more = decls.length - shown.length;
	const rest = more > 0 ? ` (+${more} more in osui.utilities.json)` : '';
	return `${shown.join('; ')}${rest}`;
}

/**
 * A row for one class: its plain declarations, else its first variant with the context it applies in.
 * @param {import('./utilities.mjs').UtilityClass} c
 */
function singletonRow(c) {
	const legacy = classifyName(c.name).conformant ? '' : ' [legacy name]';
	if (c.declarations.length) return `- ${c.name} → ${declText(c.declarations)}${legacy}`;
	const v = c.variants[0];
	return v ? `- ${c.name} → [${v.context}] ${declText(v.declarations)}${legacy}` : `- ${c.name}${legacy}`;
}

/**
 * A row for a template group: the key with its placeholders, the properties it sets, the values the
 * placeholders take. `margin-{side}-{step}` stands for 48 classes.
 * @param {import('./utilities.mjs').TemplateGroup} g
 */
function templateRow(g) {
	const parts = [];
	if (g.sides.length) parts.push(`side: ${g.sides.join(' ')}`);
	if (g.steps.length) parts.push(`step: ${g.steps.join(' ')}`);
	if (g.hues.length) parts.push(`hue: ${g.hues.join(' ')}`);
	if (g.shades.length) parts.push(`shade: ${g.shades.join(' ')}`);
	if (g.radii.length) parts.push(`radius: ${g.radii.join(' ')}`);
	if (g.aligns.length) parts.push(`align: ${g.aligns.join(' ')}`);
	if (g.ns.length) parts.push(`n: ${g.ns.join(' ')}`);
	const props = g.props.length ? g.props.join(' | ') : '(variants only)';
	return `- ${g.key} → ${props} (${parts.join('; ')}; ${g.members.length} classes)`;
}

/** `xs = --token-scale-100 (4px)` per step, from the plain classes of a head. @param {Record<string, { value: string, token: string|null }>} steps */
function stepsLine(steps) {
	return Object.entries(steps)
		.map(([step, s]) => {
			const chain = parseVarChain(s.value);
			const fallback = chain?.fallback && !chain.fallback.startsWith('var(') ? ` (${chain.fallback})` : '';
			return s.token ? `${step} = ${s.token}${fallback}` : `${step} = ${s.value}`;
		})
		.join(' · ');
}

/** @param {string} a @param {string} b */

/**
 * Names compacted for a doc line: a run of numbers in one slot reads `pre-{0..10}-post`, and names that
 * share two or more leading segments read `pre-{a,b}`.
 * @param {string[]} names
 */
function compactNames(names) {
	const { runAt, taken } = numberRuns(names);
	const tails = tailGroups(names.filter((x) => !taken.has(x)));
	/** @type {string[]} */
	const out = [];
	const done = new Set();
	for (const n of names) {
		const run = runAt.get(n);
		if (run) out.push(run);
		if (taken.has(n) || done.has(n)) continue;
		const head = tailHead(n);
		const group = head ? (tails.get(head) ?? [n]) : [n];
		if (group.length > 1) out.push(`${head}{${group.map((g) => g.slice(head.length)).join(',')}}`);
		else out.push(n);
		for (const g of group) done.add(g);
	}
	return out;
}

/**
 * Runs of consecutive numbers in one slot of otherwise equal names: the run text keyed by the first member in
 * `names`, and every member the runs cover.
 * @param {string[]} names
 */
function numberRuns(names) {
	/** @type {Map<string, number[]>} */
	const slots = new Map();
	for (const n of names) {
		const slot = numericSlot(n);
		if (slot) slots.set(slot.key, [...(slots.get(slot.key) ?? []), slot.value]);
	}
	const taken = new Set();
	/** @type {Map<string, string>} */
	const runAt = new Map();
	for (const [key, nums] of slots) {
		nums.sort((a, b) => a - b);
		const consecutive = nums.every((v, i) => i === 0 || v === nums[i - 1] + 1);
		if (nums.length < 2 || !consecutive) continue;
		const [pre, post] = key.split('\u0000');
		const members = nums.map((v) => `${pre}${v}${post}`);
		runAt.set(
			names.find((n) => members.includes(n)) ?? members[0],
			`${pre}{${nums[0]}..${nums.at(-1)}}${post}`
		);
		for (const m of members) taken.add(m);
	}
	return { runAt, taken };
}

/** Whether a name segment is a whole number. @param {string} s */
const isDigits = (s) => s.length > 0 && [...s].every((ch) => ch >= '0' && ch <= '9');

/**
 * The last all-digit segment of a hyphenated name, with the text before and after it as the slot key:
 * `background-neutral-3-lightest` → key `background-neutral-\u0000-lightest`, value 3. Null without one.
 * @param {string} n
 */
function numericSlot(n) {
	const segments = n.split('-');
	let i = segments.length - 1;
	while (i > 0 && !isDigits(segments[i])) i--;
	if (i <= 0) return null;
	const pre = `${segments.slice(0, i).join('-')}-`;
	const post = i < segments.length - 1 ? `-${segments.slice(i + 1).join('-')}` : '';
	return { key: `${pre}\u0000${post}`, value: Number(segments[i]) };
}

/** The leading segments of a name when there are at least two (`background-teal-`), else ''. @param {string} n */
function tailHead(n) {
	const i = n.lastIndexOf('-');
	return i > 0 && n.slice(0, i).includes('-') ? n.slice(0, i + 1) : '';
}

/** Names grouped by their leading segments. @param {string[]} names */
function tailGroups(names) {
	/** @type {Map<string, string[]>} */
	const tails = new Map();
	for (const n of names) {
		const head = tailHead(n);
		if (head) tails.set(head, [...(tails.get(head) ?? []), n]);
	}
	return tails;
}

/** The segments two names share at the start and at the end. @param {string} a @param {string} b */
function sharedEnds(a, b) {
	const sa = a.split('-');
	const sb = b.split('-');
	let p = 0;
	while (p < sa.length && p < sb.length && sa[p] === sb[p]) p++;
	let s = 0;
	while (s < sa.length - p && s < sb.length - p && sa[sa.length - 1 - s] === sb[sb.length - 1 - s]) s++;
	return {
		shared: p + s,
		midA: sa.slice(p, sa.length - s).join('-'),
		midB: sb.slice(p, sb.length - s).join('-'),
	};
}

/**
 * Doc lines for the synonym groups (canonical name first in each group), compacted: pairs that add the same
 * suffix or swap the same segment are listed together; number runs collapse.
 * @param {string[][]} groups
 * @returns {string[]}
 */
export function synonymLines(groups) {
	/** @type {Map<string, { line: (names: string[]) => string, names: string[] }>} */
	const buckets = new Map();
	/** @type {{ key: string|null, text?: string }[]} */
	const order = [];
	for (const g of groups) {
		if (g.length !== 2) {
			order.push({ key: null, text: `- ${compactNames(g).join(' = ')}` });
			continue;
		}
		const [a, b] = g;
		const { shared, midA, midB } = sharedEnds(a, b);
		/** @type {string|null} */
		let key = null;
		if (shared > 0 && midA === '' && midB) key = `suffix:${midB}`;
		else if (shared > 0 && midA && midB) key = `swap:${midA}>${midB}`;
		if (key === null) {
			order.push({ key: null, text: `- ${a} = ${b}` });
			continue;
		}
		if (!buckets.has(key)) {
			const line = key.startsWith('suffix:')
				? (/** @type {string[]} */ names) => `- ${compactNames(names).join(', ')} = same + -${midB}`
				: (/** @type {string[]} */ names) =>
						`- ${compactNames(names).join(', ')} = same with ${midB} for ${midA}`;
			buckets.set(key, { line, names: [] });
			order.push({ key });
		}
		/** @type {{ line: (names: string[]) => string, names: string[] }} */ (buckets.get(key)).names.push(a);
	}
	return order.map((o) => {
		if (o.key === null) return /** @type {string} */ (o.text);
		const bucket = /** @type {{ line: (names: string[]) => string, names: string[] }} */ (buckets.get(o.key));
		return bucket.names.length === 1
			? `- ${bucket.names[0]} = ${synonymOf(bucket.names[0], o.key)}`
			: bucket.line(bucket.names);
	});
}

/** The synonym a bucket key describes for one name. @param {string} name @param {string} key */
function synonymOf(name, key) {
	if (key.startsWith('suffix:')) return `${name}-${key.slice('suffix:'.length)}`;
	const [from, to] = key.slice('swap:'.length).split('>');
	// the swapped segment sits at the start, in the middle or at the end of the name: plain string checks, no regex
	const segments = name.split('-').map((s) => (s === from ? to : s));
	return segments.join('-');
}

/**
 * llms-utilities.txt — the utility grammar first, then every family as template rows (a placeholder
 * per variable segment) and single rows with their declarations. Generated from the compiled partials
 * through the same reader the utilities suite measures, so U04 checks this file covers every class.
 * @param {import('./context.mjs').EvalContext} ctx
 */
export function renderUtilities(ctx) {
	const families = utilityFamilies(ctx).filter((f) => !f.error);
	const all = families.flatMap((f) => f.classes);
	const margin = families.find((f) => f.name === 'space-margin');
	const hues = HUES.filter((h) => all.some((c) => c.name === `background-${h}` || c.name === `text-${h}`));
	const legacy = all.filter((c) => !classifyName(c.name).conformant).map((c) => c.name);
	const lines = [
		'# OutSystems UI — utility classes',
		'',
		SINGLE_THEME_SCOPE,
		'',
		`${all.length} classes in ${families.length} families, generated from src/scss/05-useful and the design tokens. Machine-readable, with every declaration: osui.utilities.json (schema/osui.utilities.schema.json).`,
		'',
		'## Grammar',
		'',
		'- Name: <property>[-<side>][-<value>], long-form, no abbreviations (margin-top-base, display-flex, justify-content-space-between). Tailwind-style short names (p-4, mt-2) do not exist.',
		`- Property heads: ${GRAMMAR_HEADS.join(' ')}.`,
		'- Sides: top bottom left right (left/right compile to the logical inline-start/inline-end) · x = inline · y = block.',
		`- Steps, the size scale: ${STEPS.join(' ')}. Values: ${margin ? stepsLine(stepValues(margin.classes, 'margin')) : 'see the spacing family'}.`,
		`- Colours: background-<hue>[-<shade>] and text-<hue>[-<shade>]; hues: ${hues.join(' ')}; shades: ${SHADES.join(' ')} (no suffix = base). Neutrals are numbered: background-neutral-<0..10>[-lightest], text-neutral-<0..10>[-darker].`,
		'- Responsive: no prefixes. The runtime sets phone / tablet / desktop on <body>; write `.phone .x { … }` for a viewport rule. Only phone-full-width and tablet-full-width ship as viewport helpers.',
		'- A row with {placeholders} stands for every combination of the listed values (margin-{side}-{step} → margin-top-xs, margin-x-base, …). A row without braces is one class. [legacy name] marks a name outside the grammar.',
		'',
	];
	for (const f of families) {
		const groups = templateGroups(f.classes);
		const templates = groups.filter((g) => g.template).sort((a, b) => b.members.length - a.members.length);
		const singles = groups.filter((g) => !g.template).flatMap((g) => g.members);
		lines.push(`## ${f.title} (${f.classes.length} classes; ${f.file})`, '');
		for (const g of templates) lines.push(templateRow(g));
		for (const c of singles) lines.push(singletonRow(c));
		lines.push('');
	}
	const groups = synonymGroups(all);
	if (groups.length) {
		lines.push(
			`## Synonyms (${groups.length} groups: same declarations; the first name is canonical, {a..b} a number run, {a,b} alternatives)`,
			'',
			...synonymLines(groups),
			''
		);
	}
	lines.push(
		`## Legacy names (${legacy.length})`,
		'',
		'Names outside the grammar, kept for compatibility; their effect is in their family row above. Prefer the grammar form when one exists (display-none over hidden, font-bold over bold).',
		'',
		legacy.join(' '),
		''
	);
	return `${lines.join('\n')}\n`;
}

/**
 * osui.utilities.json — every utility class with its declarations, variants and tokens, plus the
 * grammar, machine-readable.
 * @param {import('./context.mjs').EvalContext} ctx
 */
export function buildUtilitiesManifest(ctx) {
	const families = utilityFamilies(ctx);
	// the canonical name of every class that shares its declarations with another (the grammar form, else the shortest)
	const canonicalOf = new Map(
		synonymGroups(families.flatMap((f) => f.classes)).flatMap((g) => g.map((n) => [n, g[0]]))
	);
	return {
		$schema: './schema/osui.utilities.schema.json',
		version: MANIFEST_VERSION,
		source: 'scripts/docs-ai-generator/generate-ai-docs.mjs',
		grammar: {
			pattern: '<property>[-<side>][-<value>]',
			heads: [...GRAMMAR_HEADS],
			sides: [...SIDES],
			steps: [...STEPS],
			shades: [...SHADES],
			hues: [...HUES],
		},
		families: families.map((f) => ({
			name: f.name,
			title: f.title,
			file: f.file,
			classes: f.classes.map((c) => ({
				name: c.name,
				conformant: classifyName(c.name).conformant,
				canonical: canonicalOf.get(c.name) ?? null,
				template: templateKey(c.name),
				declarations: c.declarations,
				variants: c.variants,
				tokens: c.tokens,
			})),
		})),
	};
}

/**
 * The text with its trailing newlines collapsed to exactly one. A loop, not a regex: `/\n*$/` backtracks
 * quadratically on a long run of newlines.
 * @param {string} text
 */
function withOneFinalNewline(text) {
	let end = text.length;
	while (end > 0 && text[end - 1] === '\n') end--;
	return `${text.slice(0, end)}\n`;
}

/**
 * Write the whole docs set.
 * @param {import('./context.mjs').EvalContext} ctx
 * @param {string} outDir
 */
export function writeDocs(ctx, outDir) {
	const manifest = buildManifest(ctx);
	const blocks = buildBlocksManifest(ctx);
	fs.mkdirSync(outDir, { recursive: true });
	const files = {
		'osui.components.json': `${JSON.stringify(manifest, null, '\t')}\n`,
		'llms.txt': renderIndex(manifest, blocks),
		'osui.blocks.json': `${JSON.stringify(blocks, null, '\t')}\n`,
		'llms-blocks.txt': renderBlockCards(blocks),
		'osui.enums.json': `${JSON.stringify(buildEnumsManifest(ctx), null, '\t')}\n`,
		// the icons and utilities manifests are large lookup tables read by programs, never by people: compact JSON
		'osui.icons.json': `${JSON.stringify(buildIconsManifest(ctx))}\n`,
		'llms-components.txt': renderComponentCards(manifest),
		'llms-tokens.txt': renderTokens(ctx, manifest),
		'llms-utilities.txt': renderUtilities(ctx),
		'osui.utilities.json': `${JSON.stringify(buildUtilitiesManifest(ctx))}\n`,
		...Object.fromEntries(
			Object.values(manifest.components).map((c) => [
				c.schema,
				`${JSON.stringify(configSchemaOf(c), null, '\t')}\n`,
			])
		),
		'llms-patterns.txt': renderCssComponents(ctx),
		'llms-platform.txt': `${renderPlatformSection(
			new Set([...Object.keys(manifest.components), ...ctx.inventory.cssComponents.map((c) => c.name)])
		)}\n`,
	};
	fs.mkdirSync(insideDir(outDir, 'schema', 'configs'), { recursive: true });
	// Exactly one final newline: editors that trim a trailing blank line would otherwise make the committed copy
	// differ from a fresh run, and the CI drift gate (`npm run docs:check`) would fail on it.
	for (const [name, text] of Object.entries(files))
		fs.writeFileSync(insideDir(outDir, ...name.split('/')), withOneFinalNewline(text));
	return Object.keys(files).map((f) => path.join(outDir, ...f.split('/')));
}
