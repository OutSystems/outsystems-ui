import React from 'react';
import { RECIPE_FULL_BLEED, RECIPE_PINNED_CONTROLS, recipeCode } from '../duo';
import { PatternDocShell, PdCodeBlock, PdDivider, PdExample, PdList, PdSection } from '../pattern-docs/PatternDocShell';
import {
	DO_ITEMS,
	DONT_ITEMS,
	FOLD_AWARE_CODE,
	JS_PROBE_CODE,
	MEASURED_SOURCES,
	OFFICIAL_SOURCES,
	POSE_CLASS_ROWS,
	type SourceLink,
	ZERO_INSET_ITEMS,
} from './foldable-data';

const JUMP_LINKS: Array<{ id: string; label: string }> = [
	{ id: 'the-device', label: 'The device' },
	{ id: 'the-insets', label: 'The four insets' },
	{ id: 'insets-per-pose', label: 'Insets per pose' },
	{ id: 'library-behaviour', label: 'What the library does' },
	{ id: 'recipes', label: 'Recipes' },
	{ id: 'do-dont', label: 'Do & don\u2019t' },
	{ id: 'zero-insets', label: 'When insets read 0' },
	{ id: 'other-foldables', label: 'Other foldables' },
	{ id: 'sources', label: 'Sources' },
];

function JumpLink({ id, label }: Readonly<{ id: string; label: string }>) {
	return (
		<a
			className="pd-btn pd-btn--ghost"
			href={`#${id}`}
			onClick={(e) => {
				e.preventDefault();
				document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}}
		>
			{label}
		</a>
	);
}

function Guidance({ doItems, dontItems }: Readonly<{ doItems: string[]; dontItems: string[] }>) {
	return (
		<div className="pd-guidance">
			<div className="pd-guidance__card pd-guidance__card--do">
				<h3>Do</h3>
				<ul className="pd-guidance__list">
					{doItems.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</div>
			<div className="pd-guidance__card pd-guidance__card--dont">
				<h3>Don&rsquo;t</h3>
				<ul className="pd-guidance__list">
					{dontItems.map((item) => (
						<li key={item}>{item}</li>
					))}
				</ul>
			</div>
		</div>
	);
}

function SourceList({ sources }: Readonly<{ sources: SourceLink[] }>) {
	return (
		<ul className="pd-list">
			{sources.map((s) => (
				<li key={s.url}>
					<a href={s.url} target="_blank" rel="noopener noreferrer">
						{s.label} ↗
					</a>{' '}
					— {s.note}
				</li>
			))}
		</ul>
	);
}

type FoldableDocPageProps = Readonly<{
	/** Canvas nodes — rendered from MDX so Storybook resolves `Canvas of={…}` as stories. */
	outerDisplay: React.ReactNode;
	rotation: React.ReactNode;
	innerDisplay: React.ReactNode;
	splitView: React.ReactNode;
	fullBleed: React.ReactNode;
	pinnedControls: React.ReactNode;
}>;

/**
 * "Foldable devices" docs page: everything an app developer can get from the
 * safe-area insets to design for the iPhone Duo, with live examples rendered by
 * the compiled bundle in Duo-posed device frames (stories/_helpers/duo.ts).
 */
export function FoldableDocPage({
	outerDisplay,
	rotation,
	innerDisplay,
	splitView,
	fullBleed,
	pinnedControls,
}: FoldableDocPageProps) {
	return (
		<PatternDocShell
			eyebrow="Layouts · Adaptive"
			title="Foldable devices"
			lede={
				<>
					The iPhone Duo reports the space its cameras and side controls occupy through four safe-area insets,
					surfaced in OutSystems UI as <code>var(--os-safe-area-top/right/bottom/left)</code>. The native
					layout already consumes them in every orientation, and the same four variables are everything an app
					needs to design screens that clear the camera column, follow it across rotation and fold, and stay
					full-bleed. This page shows what each pose reports, what the library does with it, and recipes for
					your own CSS.
				</>
			}
			toolbar={
				<>
					{JUMP_LINKS.map((l) => (
						<JumpLink key={l.id} {...l} />
					))}
				</>
			}
		>
			<PdSection id="the-device" title="The device and its poses">
				<p>
					The iPhone Duo has two displays: the compact <strong>outer display</strong> when the device is
					closed, and the large <strong>inner display</strong> when it is open. Each display has its own front
					camera (the inner one hides until it is used). Because the outer display is wider and shorter than
					other iPhones, iOS moves toolbars, tab bars and the status bar to a vertical column on the{' '}
					<strong>side</strong>, next to the camera; the column stays on the side in landscape and flips edges
					when the device turns. The OutSystems platform classifies each pose with the usual body classes,
					purely by window size:
				</p>
				<div className="pd-table-wrap">
					<table className="pd-table">
						<thead>
							<tr>
								<th>Pose</th>
								<th>Window (CSS px)</th>
								<th>Body classes</th>
								<th>Why</th>
							</tr>
						</thead>
						<tbody>
							{POSE_CLASS_ROWS.map((row) => (
								<tr key={row.pose}>
									<td>{row.pose}</td>
									<td>
										<code>{row.window}</code>
									</td>
									<td>
										<code>{row.classes}</code>
									</td>
									<td>{row.note}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</PdSection>

			<PdDivider />

			<PdSection id="the-insets" title="The four insets">
				<p>
					With <code>viewport-fit=cover</code> (which OutSystems UI sets), the page extends under the system
					UI and iOS reports how far each edge must move in. OutSystems UI wraps each value as{' '}
					<code>--os-safe-area-&#123;side&#125;</code> <br /> On the Duo:
				</p>
				<PdList
					items={[
						<>
							<strong>right / left</strong> — the camera and side-controls column (~84px). On the outer
							display it always arrives as a side inset — never as a top one — sits on ONE side at a time,
							and flips when the closed device turns. These are physical values: they do not mirror in
							RTL, so pad with physical <code>left</code>/<code>right</code> when you read them.
						</>,
						<>
							<strong>top</strong> — the status area when the bars are horizontal: 82px on the inner
							display, 0 on the outer display, where the bars are on the side. The camera itself never
							adds an inset — it lives inside the column or the top band.
						</>,
						<>
							<strong>bottom</strong> — the home indicator, 34px in every pose.
						</>,
						<>
							<strong>per window</strong> — in Split View each app window gets its own insets: the pane
							next to the controls carries the 84px, the other pane reports 0.
						</>,
					]}
				/>
			</PdSection>

			<PdDivider />

			<PdSection id="insets-per-pose" title="Insets per pose">
				<div className="pd-examples">
					<PdExample
						title="Outer display"
						description="The 84px camera and side-controls column arrives as a side inset. The red bands draw the exact variables the layout reads."
					>
						{outerDisplay}
					</PdExample>
					<PdExample
						title="Rotation flips the side"
						description="Turn the closed device and the 84px column moves to the other edge — env() updates live, no reload and no JavaScript."
					>
						{rotation}
					</PdExample>
					<PdExample
						title="Inner display"
						description="Upright: an 82px top inset and horizontal bars (still a phone at 669px). Sideways: the bars go back to the side, and at 951px the platform classes the window as a tablet."
					>
						{innerDisplay}
					</PdExample>
					<PdExample
						title="Split View"
						description="Each window reports its own insets: the pane beside the system column carries the 84px, the other reports 0. Inset-driven CSS handles this for free; device detection cannot."
					>
						{splitView}
					</PdExample>
				</div>
			</PdSection>

			<PdDivider />

			<PdSection id="library-behaviour" title="What OutSystems UI already does">
				<p>
					Since version 3.1.1 the native layout pads the side insets in <strong>every orientation</strong>,
					with no platform or device condition: the header and the bottom bar pad themselves (their
					backgrounds keep painting edge to edge while the items move in), and the content receives the inset
					through the <code>--osui-layout-content-padding-left/right</code> knobs, whose default is{' '}
					<code>calc(inset + gutter)</code>. Blank layouts are included — a custom splash clears the camera
					like any other screen — and the login screen is carved out because it pads all four insets on its
					own background element. A full-bleed screen opts out per layout:{' '}
					<code>--osui-layout-content-padding-left/right: 0px</code>.
				</p>
			</PdSection>

			<PdDivider />

			<PdSection id="recipes" title="Recipes">
				<div className="pd-examples">
					<PdExample
						title="Blank layout and the full-bleed opt-out"
						description="A blank layout keeps the content inset. A deliberately full-bleed screen resets the two content side knobs on its layout."
					>
						{fullBleed}
						<PdCodeBlock>{recipeCode(RECIPE_FULL_BLEED)}</PdCodeBlock>
					</PdExample>
					<PdExample
						title="Pinned controls"
						description="Compose the inset into the offset of a fixed control, so it pins to the free corner in every pose."
					>
						{pinnedControls}
						<PdCodeBlock>{recipeCode(RECIPE_PINNED_CONTROLS)}</PdCodeBlock>
					</PdExample>
				</div>
				<h3>Reading the insets in JavaScript</h3>
				<p>
					<code>getPropertyValue(&apos;--os-safe-area-top&apos;)</code> returns the unresolved{' '}
					<code>max()</code> expression. To get pixels, resolve the four variables through a hidden probe
					element:
				</p>
				<PdCodeBlock>{JS_PROBE_CODE}</PdCodeBlock>
				<h3>Fold-aware layouts (progressive enhancement)</h3>
				<p>
					The fold itself is not an inset. The Device Posture and Viewport Segments APIs describe it; use them
					only as an enhancement, because a layout must work without them:
				</p>
				<PdCodeBlock>{FOLD_AWARE_CODE}</PdCodeBlock>
			</PdSection>

			<PdDivider />

			<PdSection id="do-dont" title="Do and don&rsquo;t">
				<Guidance doItems={DO_ITEMS} dontItems={DONT_ITEMS} />
			</PdSection>

			<PdDivider />

			<PdSection id="zero-insets" title="When insets read 0">
				<PdList items={ZERO_INSET_ITEMS} />
			</PdSection>

			<PdDivider />

			<PdSection id="other-foldables" title="Other foldables">
				<p>
					Nothing on this page is Duo-specific. Android foldables report no hinge inset either; what reaches
					the page is the shell&rsquo;s <code>--safe-area-inset-*</code> variables (the fallback half of{' '}
					<code>--os-safe-area-*</code>) plus <code>--status-bar-height</code> for the top. Any future device
					that reports a side inset in any pose gets the same layout behaviour with no code change — that is
					the point of reading the insets instead of detecting hardware. For the fold itself, the Viewport
					Segments API above is the cross-vendor surface (shipping in Chromium, preview in Safari).
				</p>
			</PdSection>

			<PdDivider />

			<PdSection id="sources" title="Sources">
				<h3>Official</h3>
				<SourceList sources={OFFICIAL_SOURCES} />
				<h3>Measured (unofficial)</h3>
				<p>Third-party measurements taken in the simulator; Apple does not publish these numbers.</p>
				<SourceList sources={MEASURED_SOURCES} />
			</PdSection>
		</PatternDocShell>
	);
}
