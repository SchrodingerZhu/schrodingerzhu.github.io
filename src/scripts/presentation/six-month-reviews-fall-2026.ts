// Choreographies for the fall 2026 six-month review. Lengths are millimeters
// on the 320 x 180 page, measured from its top left corner, and times are
// seconds after a slide comes up. Each slide is complete within two seconds.

import type { Deck } from "./player";
import {
	center,
	sameColor,
	stagger,
	type Box,
	type Choreography,
	type Leaf,
	type Scene,
	type Selection,
} from "./scene";

const NAVY = "#001e5f";
const DANDELION = "#ffd82b";
const AZURE = "#2a5fc4";
const PALE = "#f2f5fa";
const QUIET = "#3f4e63";
const WHITE = "#ffffff";
/** Azure at 45% on white: axes on a navy page. */
const AXIS = "#9fb7e4";
/** Azure at 35% on white: tiles that are not reused. */
const TILE = "#b4c7ea";

const centerX = (leaf: Leaf) => center(leaf.box).x;
const centerY = (leaf: Leaf) => center(leaf.box).y;

/** Start times that run from `start` to `end` across `span`, left to right. */
function across(span: Box, start: number, end: number): (leaf: Leaf) => number {
	return (leaf) => start + ((end - start) * (centerX(leaf) - span.x)) / (span.width || 1);
}

/** Start times that run from `start` to `end` down `span`. */
function down(span: Box, start: number, end: number): (leaf: Leaf) => number {
	return (leaf) => start + ((end - start) * (centerY(leaf) - span.y)) / (span.height || 1);
}

/** The frame title with its rule, and the page number. */
function heading(scene: Scene): void {
	const top = scene.rest.within(scene.region(0, 0, 320, 32));
	top.texts().rise({ duration: 0.45, distance: 2 });
	top.shapes().filled(DANDELION).grow({ at: 0.1, duration: 0.5 });
	scene.rest.within(scene.region(296, 166, 320, 180)).fade({ duration: 0.3 });
}

/** The publication status in the lower left corner. */
function statusTag(scene: Scene, at: number): void {
	scene.rest.within(scene.region(0, 164, 200, 180)).rise({ at, distance: 2 });
}

/** Pale panels that hold a part of a slide, in reading order. */
function panels(scene: Scene): readonly Leaf[] {
	return scene.rest
		.shapes()
		.filled(PALE)
		.where((leaf) => leaf.box.width > 60 && leaf.box.height > 14)
		.sorted((leaf) => Math.round(leaf.box.y / 10) * 1000 + leaf.box.x).leaves;
}

/** What is drawn on top of a panel. */
function contents(scene: Scene, panel: Leaf): Selection {
	return scene.rest.within(panel.box).where((leaf) => leaf !== panel);
}

/** The lines, each with the arrow tip that is painted right after it. */
function arrows(scene: Scene, lines: Selection): Selection {
	const all = scene.all.leaves;
	return scene.pick(
		...lines.leaves.flatMap((line) => {
			const tip = all[line.index + 1];
			return tip && !tip.text && sameColor(tip.fill, line.stroke ?? "") ? [line, tip] : [line];
		}),
	);
}

/** A filled shape together with what is written on it, as one object. */
function labeled(scene: Scene, shape: Leaf): Selection {
	return scene.rest.within(shape.box);
}

/**
 * Opening and closing pages: the mosaic builds up tile by tile along its
 * diagonal, and the lines of text come up one after another.
 */
function cover(mosaicLeft: number): Choreography {
	return (scene) => {
		const mosaic = scene.rest.within(scene.region(mosaicLeft, 0, mosaicLeft + 90, 180));
		for (let column = 0; column < 3; column++) {
			for (let row = 0; row < 6; row++) {
				const tile = mosaic.within(
					scene.region(
						mosaicLeft + 30 * column,
						30 * row,
						mosaicLeft + 30 * column + 30,
						30 * row + 30,
					),
				);
				const [ground, ...figure] = tile.leaves;
				const at = 0.05 + 0.055 * (column + row);
				if (ground) scene.pick(ground).fade({ at, duration: 0.3 });
				scene.pick(...figure).pop({ at: at + 0.12, together: true });
			}
		}
		scene.rest.shapes().filled(DANDELION).grow({ at: 0.4 });
		scene.rest.rows(6).forEach((row, index) => row.rise({ at: 0.15 + 0.12 * index, distance: 4 }));
	};
}

/** Divider pages: the emblem pops up and the progress marks step in. */
const divider: Choreography = (scene) => {
	const emblem = scene.rest.within(scene.region(170, 20, 310, 160));
	emblem.shapes().filled(AZURE).pop({ duration: 0.6 });
	emblem.shapes().filled(DANDELION).pop({ at: 0.1, duration: 0.6 });
	emblem.pop({ at: 0.28, together: true });

	const marks = scene.rest.shapes().within(scene.region(0, 150, 170, 162));
	scene.rest
		.texts()
		.rows(6)
		.forEach((row, index) => row.rise({ at: 0.12 + 0.1 * index, distance: 4 }));
	scene.rest.shapes().without(marks).grow({ at: 0.4 });
	marks.filled(AZURE).sorted(centerX).rise({ at: stagger(0.5, 0.07), from: "left" });
	marks.pop({ at: 0.72 });
};

/**
 * The punched card: time runs toward the viewer, so the rows are printed
 * and punched from the far edge to the near one while the head traces its
 * path across them.
 */
const spaceTime: Choreography = (scene) => {
	heading(scene);
	const card = scene.rest.shapes().where((leaf) => leaf.box.width > 150);
	card.fade({ at: 0.05, duration: 0.5 });
	const clock = down(card.box, 0.3, 1.25);

	const head = scene.trail(scene.rest.lines().stroked(DANDELION), 0.35, 1.25);
	head.draw();
	scene.rest.shapes().filled(DANDELION).pop({ at: head.pass(-0.05), duration: 0.35 });

	scene.rest
		.where((leaf) => sameColor(leaf.fill ?? leaf.stroke, AXIS))
		.draw({ at: 0.3, duration: 0.5 });
	scene.rest.texts().fade({ at: clock, duration: 0.3 });
	scene.rest.shapes().filled(AZURE, PALE).pop({ at: clock, duration: 0.3 });
	scene.rest.draw({ at: 1.1, duration: 0.3 });
};

/**
 * Two readings of reuse over the same axes. In each panel the accesses
 * arrive in time order, then the kept link, then the lost one.
 */
const dataReuse: Choreography = (scene) => {
	heading(scene);
	panels(scene).forEach((panel, index) => {
		const start = 0.1 + 0.15 * index;
		const inside = contents(scene, panel);
		scene.pick(panel).fade({ at: start });
		inside
			.where((leaf) => centerY(leaf) > panel.box.y + 92)
			.rise({ at: start + 0.2, distance: 2 });
		inside
			.shapes()
			.filled(WHITE)
			.where((leaf) => leaf.box.width > 80)
			.sweep({ at: stagger(start + 0.05, 0.03), duration: 0.45 });

		const lost = arrows(
			scene,
			inside.lines().where((leaf) => leaf.dashed),
		);
		const fresh = inside.where((leaf) => leaf.dashed).without(lost);
		const kept = inside.lines().stroked(DANDELION);
		const moment = start + 0.2;
		inside
			.shapes()
			.filled(AZURE)
			.sorted((leaf) => leaf.box.x * 10 + leaf.box.y)
			.pop({ at: stagger(moment, 0.05), duration: 0.4 });
		kept.draw({ at: moment + 0.25, duration: 0.35 });
		inside
			.shapes()
			.filled(DANDELION)
			.sorted(centerY)
			.pop({ at: stagger(moment + 0.5, 0.05), duration: 0.4 });
		lost.draw({ at: moment + 0.45, duration: 0.4 });
		fresh.sorted(centerY).pop({ at: stagger(moment + 0.8, 0.05), duration: 0.4 });
		inside
			.where((leaf) => !leaf.text && sameColor(leaf.stroke ?? leaf.fill, QUIET))
			.draw({ at: start + 0.1, duration: 0.45 });
		inside.fade({ at: moment + 0.4 });
	});
};

/**
 * The sheet comes in from the horizon, then each lens projects up from its
 * spot on the sheet and shows its IR.
 */
const layers: Choreography = (scene) => {
	heading(scene);
	const floor = scene.rest.within(scene.region(0, 118, 320, 172));
	floor.shapes().where((leaf) => leaf.fill !== null && leaf.box.width > 200).fade({ at: 0.05 });
	floor
		.lines()
		.where((leaf) => leaf.box.width > 12 || leaf.box.height > 12)
		.sweep({ at: 0.1, duration: 0.6, from: "top" });

	[62, 160, 258].forEach((x, index) => {
		const start = 0.3 + 0.15 * index;
		const column = scene.rest.within(scene.region(x - 48, 32, x + 48, 152));
		column.lines().stroked(WHITE).pop({ at: start, duration: 0.4 });
		column
			.shapes()
			.filled(WHITE)
			.where((leaf) => centerY(leaf) > 105)
			.grow({ at: start + 0.1, duration: 0.45, from: "bottom" });
		column
			.where((leaf) => !leaf.text && leaf.box.width > 50)
			.pop({ at: start + 0.25, together: true });
		column
			.texts()
			.where((leaf) => centerY(leaf) < 60)
			.rise({ at: start + 0.3, distance: 2 });
		arrows(scene, column.lines()).draw({ at: start + 0.55, duration: 0.45 });
		column.sorted((leaf) => leaf.index).pop({ at: stagger(start + 0.5, 0.012), duration: 0.35 });
	});
};

/** The claim is stated first; the three papers follow from it. */
const outline: Choreography = (scene) => {
	heading(scene);
	const [claim, ...cards] = panels(scene);
	if (!claim) return;
	scene.pick(claim).sweep({ at: 0.1, duration: 0.5 });
	const statement = contents(scene, claim);
	statement.shapes().grow({ at: 0.3, from: "top" });
	statement.rows(4).forEach((row, index) => row.rise({ at: 0.35 + 0.1 * index, from: "left" }));

	cards.forEach((card, index) => {
		const start = 0.55 + 0.12 * index;
		const inside = contents(scene, card);
		scene.pick(card).rise({ at: start });
		const badge = inside.shapes().filled(DANDELION).leaves[0];
		if (badge) labeled(scene, badge).pop({ at: start + 0.15, together: true });
		inside.rows(4).forEach((row, line) => row.rise({ at: start + 0.12 + 0.05 * line }));
	});
};

/**
 * One pen draws the past, this term, and the plan as a single path; every
 * event appears when the pen reaches it.
 */
const timeline: Choreography = (scene) => {
	heading(scene);
	const path = scene.trail(
		scene.rest.lines().where((leaf) => leaf.box.width > 100),
		0.1,
		1.35,
	);
	path.draw();
	for (const pill of scene.rest.shapes().where((leaf) => leaf.box.width > 15).leaves) {
		labeled(scene, pill).pop({ at: path.at(center(pill.box)), together: true });
	}
	scene.rest.shapes().pop({ at: path.pass(-0.05), duration: 0.4 });
	scene.rest.rise({ at: path.pass(0.03), duration: 0.4, distance: 2 });
};

/**
 * The pipeline builds in the order the analysis runs: programs, IR, theory,
 * symbolic RI, model. The two extensions branch off afterwards.
 */
const localityPipeline: Choreography = (scene) => {
	heading(scene);
	statusTag(scene, 1.25);
	const stages = scene.rest
		.shapes()
		.where((leaf) => leaf.fill !== null && leaf.box.height > 50)
		.sorted(centerX);
	const row = stages.box;
	const clock = across(row, 0.15, 0.8);
	for (const stage of stages.leaves) {
		scene.pick(stage).rise({ at: clock(stage) });
		labeled(scene, stage).rise({ at: clock(stage) + 0.06 });
	}
	const main = scene.rest.where((leaf) => centerY(leaf) < row.y + row.height);
	arrows(scene, main.lines().sorted(centerX)).draw({ at: clock, duration: 0.25 });
	main.fade({ at: clock });

	const branch = scene.rest;
	const extensions = branch.shapes().filled(PALE);
	const middle = center(extensions.box).x;
	arrows(scene, branch.lines().where((leaf) => centerX(leaf) < middle)).draw({
		at: 0.85,
		duration: 0.35,
	});
	extensions.sorted(centerY).leaves.forEach((extension, index) => {
		labeled(scene, extension).pop({ at: 1.05 + 0.08 * index, together: true });
	});
	arrows(scene, branch.lines()).draw({ at: 1.25, duration: 0.35 });
};

/**
 * Three extensions of the model. Each diagram plays its own idea: a reuse
 * window projected onto one cache set, reuse intervals stretched by
 * threads, and the predecessor relation handed out in pieces.
 */
const localityExtensions: Choreography = (scene) => {
	heading(scene);
	const cards = panels(scene);
	const diagrams = cards.map((card, index) => {
		const start = 0.1 + 0.12 * index;
		const inside = contents(scene, card);
		scene.pick(card).rise({ at: start });
		inside
			.texts()
			.where((leaf) => centerY(leaf) < card.box.y + 16)
			.rise({ at: start + 0.08, distance: 2 });
		const result = inside
			.shapes()
			.filled(WHITE)
			.where((leaf) => leaf.box.width > 70).leaves[0];
		if (result) labeled(scene, result).rise({ at: 1.15 + 0.08 * index });
		return { start, box: card.box, parts: contents(scene, card) };
	});
	const [associativity, parallelism, derivation] = diagrams;
	if (!associativity || !parallelism || !derivation) return;

	// A window of the global trace keeps only the blocks that fall in its set.
	{
		const { start, box, parts } = associativity;
		const links = parts.lines().stroked(DANDELION);
		const split = links.box.y + 1;
		parts
			.where((leaf) => centerY(leaf) < split)
			.pop({ at: across(box, start + 0.25, start + 0.55), duration: 0.35 });
		links.draw({ at: start + 0.6, duration: 0.3 });
		parts
			.where((leaf) => centerY(leaf) < links.box.y + links.box.height + 10)
			.pop({ at: across(box, start + 0.75, start + 0.95), duration: 0.35 });
		parts.fade({ at: start + 0.95 });
	}

	// Each sequential interval grows first, then its parallel form.
	{
		const { start, box, parts } = parallelism;
		const bars = parts
			.shapes()
			.filled(AZURE, DANDELION)
			.where((leaf) => centerY(leaf) < box.y + 70);
		bars.clusters(centerY, 6).forEach((pair, index) => {
			const at = start + 0.3 + 0.12 * index;
			const band = pair.box;
			parts
				.texts()
				.where((leaf) => centerY(leaf) > band.y - 3 && centerY(leaf) < band.y + band.height + 7)
				.fade({ at });
			pair.filled(AZURE).grow({ at, duration: 0.45 });
			pair.grow({ at: at + 0.18, duration: 0.5 });
		});
		parts.fade({ at: start + 0.85 });
	}

	// The pieces are handed to the workers one by one.
	{
		const { start, box, parts } = derivation;
		const handoffs = parts.lines().stroked(DANDELION).sorted(centerY);
		handoffs.leaves.forEach((handoff, index) => {
			const at = start + 0.3 + 0.08 * index;
			const y = centerY(handoff);
			parts
				.shapes()
				.where((leaf) => centerX(leaf) < box.x + 45 && Math.abs(centerY(leaf) - y) < 5)
				.without(arrows(scene, scene.pick(handoff)))
				.grow({ at, duration: 0.45 });
			arrows(scene, scene.pick(handoff)).draw({ at: at + 0.15, duration: 0.3 });
			parts
				.within(scene.region(box.x + 64, y - 5, box.x + 80, y + 5))
				.pop({ at: at + 0.4, together: true, turn: 120 });
		});
		parts.fade({ at: start + 0.95 });
	}
};

/**
 * The frame of every plot comes first, then each predicted curve and its
 * simulated points sweep from small caches to large ones.
 */
const missRatioCurves: Choreography = (scene) => {
	heading(scene);
	const results = panels(scene);
	results.forEach((result, index) => {
		scene.pick(result).rise({ at: 1.05 + 0.08 * index });
		labeled(scene, result).rise({ at: 1.1 + 0.08 * index });
	});
	const figure = scene.rest;
	const shades = figure.shapes().where((leaf) => leaf.fill !== null && leaf.box.width > 15);
	shades.sorted(centerX).leaves.forEach((shade) => {
		const plot = {
			x: shade.box.x - 1.5,
			y: shade.box.y - 12,
			width: shade.box.width + 3,
			height: shade.box.height + 13,
		};
		figure
			.shapes()
			.within(plot)
			.where((leaf) => leaf.box.width < 2.5 || leaf === shade || isCurve(leaf))
			.sweep({ at: 0.35 + 0.0015 * (shade.box.x - figure.box.x), duration: 0.7 });
	});
	figure.fade({ at: 0.15 });
};

function isCurve(leaf: Leaf): boolean {
	return leaf.fill === null && leaf.box.width > 15 && leaf.box.height > 2;
}

/**
 * The points come up in order; the lowering pipeline then builds left to
 * right, and the notes attach to the stages they describe.
 */
const reussir: Choreography = (scene) => {
	heading(scene);
	statusTag(scene, 1.2);
	const stages = scene.rest
		.shapes()
		.where((leaf) => leaf.fill !== null && leaf.box.width > 40 && leaf.box.height > 18)
		.sorted(centerX);
	const row = stages.box;
	scene.rest
		.where((leaf) => centerY(leaf) < row.y - 6)
		.rows(4)
		.forEach((line, index) => line.rise({ at: 0.15 + 0.07 * index, from: "left" }));

	const clock = across(row, 0.55, 1.05);
	for (const stage of stages.leaves) {
		labeled(scene, stage).rise({ at: clock(stage) });
	}
	const flow = scene.rest.where((leaf) => centerY(leaf) < row.y + row.height);
	arrows(scene, flow.lines().sorted(centerX)).draw({ at: clock, duration: 0.25 });
	flow.fade({ at: clock });
	scene.rest.lines().draw({ at: 1.05, duration: 0.3 });
	scene.rest.rise({ at: 1.2, distance: 2 });
};

/** The cases step in from the best score to the worst; ties come last. */
const heuristics: Choreography = (scene) => {
	heading(scene);
	panels(scene).forEach((row, index) => {
		const start = 0.15 + 0.1 * index;
		const inside = contents(scene, row);
		scene.pick(row).rise({ at: start, from: "left", distance: 6 });
		const score = inside.shapes().filled(NAVY).leaves[0];
		if (score) labeled(scene, score).pop({ at: start + 0.15, together: true });
		const operation = inside.shapes().filled(WHITE).leaves[0];
		if (operation) labeled(scene, operation).pop({ at: start + 0.28, together: true });
		inside.rise({ at: start + 0.06, from: "left", distance: 6 });
	});
	scene.rest.lines().draw({ at: 0.65, duration: 0.6 });
	scene.rest.rise({ at: 0.9, from: "left", distance: 6 });
};

/**
 * Uniqueness flows from its seeds into the recursion on the left. On the
 * right the two tests are wired up top down, then merged into one branch.
 */
const optimizations: Choreography = (scene) => {
	heading(scene);
	const [recursion, merging, others] = panels(scene);
	if (!recursion || !merging || !others) return;
	for (const [panel, start] of [
		[recursion, 0.1],
		[merging, 0.2],
	] as const) {
		scene.pick(panel).fade({ at: start });
		contents(scene, panel)
			.texts()
			.where((leaf) => centerY(leaf) < panel.box.y + 16)
			.rise({ at: start + 0.08, distance: 2 });
	}

	{
		const parts = contents(scene, recursion);
		const seeds = parts.where((leaf) => centerY(leaf) < recursion.box.y + 36);
		arrows(scene, seeds.lines()).draw({ at: 0.55, duration: 0.25 });
		seeds.rise({ at: across(recursion.box, 0.3, 0.75), from: "left" });

		const [generic, unique] = parts
			.shapes()
			.where((leaf) => leaf.box.width > 30 && leaf.box.height > 15)
			.sorted(centerX).leaves;
		if (generic) labeled(scene, generic).rise({ at: 0.6 });
		if (unique) labeled(scene, unique).pop({ at: 1.0, together: true });
		arrows(scene, parts.lines().where((leaf) => leaf.box.height < 1)).draw({
			at: 0.8,
			duration: 0.3,
		});
		arrows(scene, parts.lines()).draw({ at: 1.2, duration: 0.4 });
		parts.where((leaf) => centerX(leaf) < recursion.box.x + 110).fade({ at: 0.85 });
		parts.fade({ at: 1.35 });
	}

	{
		const parts = contents(scene, merging);
		const left = merging.box.x;
		const merge = arrows(scene, parts.lines().stroked(DANDELION));
		const before = parts.where((leaf) => centerX(leaf) < left + 62).without(merge);
		const after = parts.where((leaf) => centerX(leaf) > left + 88).without(merge);
		for (const [graph, start, end] of [
			[before, 0.4, 0.8],
			[after, 1.05, 1.3],
		] as const) {
			const clock = down(graph.box, start, end);
			graph.lines().draw({ at: clock, duration: 0.2 });
			for (const node of graph.shapes().leaves) {
				labeled(scene, node).pop({ at: clock(node), duration: 0.35, together: true });
			}
		}
		merge.draw({ at: 0.9, duration: 0.25 });
		parts.fade({ at: 0.95 });
	}

	scene.pick(others).fade({ at: 1.05 });
	contents(scene, others).rise({ at: across(others.box, 1.1, 1.3), from: "left" });
};

/** Every bar grows from its axis: speedups from the left, runtimes from the floor. */
const performance: Choreography = (scene) => {
	heading(scene);
	const figure = scene.rest;
	const bars = figure
		.shapes()
		.where((leaf) => leaf.fill !== null && !isNeutral(leaf.fill) && leaf.stroke === null);
	// The speedup charts fill the left of the page; the legend lies under the
	// runtime chart on the right.
	const divide = 130;
	const legend = bars.where((leaf) => centerX(leaf) > divide && centerY(leaf) > 143);
	const plots = bars.without(legend);
	const horizontal = plots.where((leaf) => centerX(leaf) < divide);
	const clock = down(horizontal.box, 0.3, 0.75);
	horizontal.grow({ at: clock, duration: 0.6 });
	for (const bar of horizontal.leaves) {
		// The value of a bar is written on its row, past the axis.
		figure
			.texts()
			.where(
				(leaf) =>
					Math.abs(centerY(leaf) - centerY(bar)) < 2.5 &&
					leaf.box.x > bar.box.x &&
					centerX(leaf) < divide,
			)
			.fade({ at: clock(bar) + 0.35, duration: 0.3 });
	}
	const vertical = plots.without(horizontal);
	vertical.grow({ at: across(vertical.box, 0.35, 0.95), duration: 0.5, from: "bottom" });
	legend.pop({ at: across(legend.box, 0.9, 1.2), duration: 0.3 });
	figure.fade({ at: 0.15 });
};

/** White, grey, and near-white fills are the paper and the grid of a plot. */
function isNeutral(color: string): boolean {
	const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) =>
		parseInt(color.slice(start, start + 2), 16),
	);
	return Math.max(red, green, blue) - Math.min(red, green, blue) < 24;
}

/**
 * The middle card plays the traversal itself: the route runs forward on
 * one query row and backward on the next, and each tile lights up as the
 * route reaches it.
 */
const sawtooth: Choreography = (scene) => {
	heading(scene);
	statusTag(scene, 1.2);
	const [model, order, pass] = panels(scene);
	if (!model || !order || !pass) return;
	[model, order, pass].forEach((card, index) => {
		const start = 0.1 + 0.1 * index;
		scene.pick(card).rise({ at: start });
		contents(scene, card)
			.texts()
			.where((leaf) => centerY(leaf) < card.box.y + 16)
			.rise({ at: start + 0.08, distance: 2 });
	});

	{
		const parts = contents(scene, model);
		const error = parts.shapes().filled(WHITE).leaves[0];
		if (error) labeled(scene, error).rise({ at: 0.7 });
		parts.fade({ at: down(model.box, 0.2, 0.7) });
	}

	{
		const parts = contents(scene, order);
		const route = parts.lines().stroked(NAVY);
		const tip = arrows(scene, route).without(route);
		const path = scene.trail(route, 0.45, 1.2);
		parts
			.shapes()
			.filled(TILE)
			.pop({ at: path.pass(-0.1), duration: 0.3 });
		parts
			.shapes()
			.filled(DANDELION)
			.where((leaf) => leaf.box.width > 5)
			.pop({ at: path.pass(-0.02), duration: 0.35 });
		path.draw();
		tip.fade({ at: 1.15, duration: 0.2 });
		parts
			.texts()
			.where((leaf) => centerX(leaf) < order.box.x + 22)
			.fade({ at: path.pass(), duration: 0.3 });
		parts.fade({ at: 1.2 });
	}

	{
		const parts = contents(scene, pass);
		const steps = parts.shapes().filled(WHITE).sorted(centerY).leaves;
		steps.forEach((step, index) => labeled(scene, step).rise({ at: 0.45 + 0.15 * index }));
		arrows(scene, parts.lines().sorted(centerY)).draw({
			at: (leaf) => 0.6 + 0.15 * steps.filter((step) => centerY(step) < centerY(leaf)).length - 0.15,
			duration: 0.2,
		});
	}

	const banner = scene.rest
		.shapes()
		.filled(NAVY)
		.where((leaf) => leaf.box.width > 250);
	banner.sweep({ at: 0.95, duration: 0.5 });
	scene.rest.within(banner.box).rise({ at: across(banner.box, 1.1, 1.3), distance: 2 });
};

/** The two columns fill from the top, the left one slightly ahead. */
const publications: Choreography = (scene) => {
	heading(scene);
	const list = scene.rest;
	for (const [column, start] of [
		[list.where((leaf) => centerX(leaf) < 160), 0.15],
		[list.where((leaf) => centerX(leaf) >= 160), 0.3],
	] as const) {
		column.rows(3).forEach((row, index) => {
			row.rise({ at: start + 0.035 * index, distance: 2.5, duration: 0.45 });
		});
	}
};

/** The career line runs from the internships into the plan. */
const career: Choreography = (scene) => {
	heading(scene);
	const path = scene.trail(
		scene.rest.lines().where((leaf) => leaf.box.width > 60),
		0.15,
		1.05,
	);
	path.draw();
	for (const card of panels(scene)) {
		const at = path.at({ x: centerX(card), y: card.box.y - 9 });
		const inside = contents(scene, card);
		scene.pick(card).rise({ at: at + 0.05 });
		inside.rows(4).forEach((row, index) => row.rise({ at: at + 0.12 + 0.05 * index }));
	}
	scene.rest.shapes().pop({ at: path.pass(-0.05), duration: 0.4 });
	scene.rest.fade({ at: path.pass() });
};

/** Backup: the chapters come up in order, each with its sections. */
const chapters: Choreography = (scene) => {
	heading(scene);
	panels(scene).forEach((card, index) => {
		const start = 0.15 + 0.12 * index;
		const inside = contents(scene, card);
		scene.pick(card).rise({ at: start });
		const number = inside.shapes().filled(NAVY).leaves[0];
		if (number) labeled(scene, number).pop({ at: start + 0.12, together: true });
		inside.rows(3).forEach((row, line) => {
			row.rise({ at: start + 0.15 + 0.035 * line, from: "left", distance: 2 });
		});
	});
};

const slides: [string, Choreography][] = [
	["Six-Month Review, Fall 2026", cover(230)],
	["A Dynamic Space-Time Problem", spaceTime],
	["Data Reuse: A Dynamic Space-Time Problem", dataReuse],
	["Abstraction Layers for Data Reuse", layers],
	["Thesis Outline", outline],
	["Timeline", timeline],
	["Algebraic Locality Scaling Analysis for Affine Kernels", divider],
	["Algebraic Locality Scaling Analysis: the pipeline", localityPipeline],
	["Algebraic Locality Scaling Analysis: extensions", localityExtensions],
	["Algebraic Locality Scaling Analysis: miss-ratio curves", missRatioCurves],
	["Reussir: In-Place Reuse in MLIR", divider],
	["Reussir: Enabling In-Place Reuse for Functional Programs in MLIR", reussir],
	["Data Movement-Based Heuristics", heuristics],
	["Reuse-Centered Optimizations", optimizations],
	["Performance on NVIDIA GB10", performance],
	["Sawtooth Attention for CuTile", divider],
	["Sawtooth Wavefront Reordering", sawtooth],
	["Academic and Career", divider],
	["Publications and Talks", publications],
	["Career Development", career],
	["Thank you", cover(0)],
	["Backup · Thesis Outline: Chapters 1–4", chapters],
	["Backup · Thesis Outline: Chapters 5–7 and Appendix", chapters],
];

export const deck: Deck = {
	pages: "/presentation/six-month-reviews-fall-2026",
	pageWidth: 320,
	slides: slides.map(([title, choreography]) => ({ title, choreography })),
};
