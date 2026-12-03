/**
 * Shared by the CSS API reference (scripts/generate-css-api-reference.mjs) and the AI docs
 * (scripts/docs-ai-generator/lib/ai-docs.mjs), so both list the same `--osui-*` knobs. No dependencies.
 */

/**
 * The public knob that a private copy reads, from a declaration of the form
 * `--_osui-x: var(--osui-x, <default>)`: `{ name: '--osui-x', fallback: '<default>' }`, or null for any
 * other declaration. A component writes one when its default cannot sit on the component root
 * (ROU-13249, ADR-0024): the public `--osui-x` is then only read, never declared, so an app value on
 * `:root` or any ancestor inherits through, and the generators document the knob from this fallback.
 * The private name must be the public one with `_` added, and the whole value must be that one `var()`,
 * so no other declaration is taken for a knob.
 * @param {string} decl one declaration without its `;`, from SCSS source or compiled CSS
 * @returns {{ name: string, fallback: string }|null}
 */
export function privateFallbackKnob(decl) {
	const m = /^--_(osui-[a-z0-9-]+)\s*:\s*var\(\s*--(osui-[a-z0-9-]+)\s*,([\s\S]+)\)$/i.exec(decl.trim());
	if (!m || m[1] !== m[2]) return null;
	// the last `)` must close the outer var(): the fallback has to be balanced on its own
	let depth = 0;
	for (const ch of m[3]) {
		if (ch === '(') depth++;
		else if (ch === ')' && --depth < 0) return null;
	}
	const fallback = m[3].trim();
	return depth === 0 && fallback ? { name: `--${m[1]}`, fallback } : null;
}
