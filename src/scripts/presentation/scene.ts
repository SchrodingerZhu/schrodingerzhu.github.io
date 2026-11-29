// A slide is one SVG page exported from the PDF deck. A Scene splits the page
// into leaves (one drawn shape, one word, one image) and lets a choreography
// pick leaves by place, color, and kind, and bring them in with an effect.
// Every effect ends in the page exactly as exported, so a finished slide is
// still.

const SVG_NS = "http://www.w3.org/2000/svg";

export interface Point {
	x: number;
	y: number;
}

/** A rectangle in page units, with the origin at the top left of the page. */
export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

export function center(box: Box): Point {
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

export function union(boxes: readonly Box[]): Box {
	if (boxes.length === 0) return { x: 0, y: 0, width: 0, height: 0 };
	const left = Math.min(...boxes.map((box) => box.x));
	const top = Math.min(...boxes.map((box) => box.y));
	const right = Math.max(...boxes.map((box) => box.x + box.width));
	const bottom = Math.max(...boxes.map((box) => box.y + box.height));
	return { x: left, y: top, width: right - left, height: bottom - top };
}

export function contains(box: Box, point: Point, margin = 0): boolean {
	return (
		point.x >= box.x - margin &&
		point.x <= box.x + box.width + margin &&
		point.y >= box.y - margin &&
		point.y <= box.y + box.height + margin
	);
}

export interface Leaf {
	/** Group that wraps the drawn element; effects animate this group. */
	readonly node: SVGGElement;
	readonly source: SVGGraphicsElement;
	readonly box: Box;
	readonly text: boolean;
	/** Colors as lowercase #rrggbb, or null when the leaf has none. */
	readonly fill: string | null;
	readonly stroke: string | null;
	readonly dashed: boolean;
	/** Position in paint order. */
	readonly index: number;
}

interface Placement {
	/** Maps page user units into the coordinate system of the leaf's group. */
	toLocal: DOMMatrix;
	localBox: DOMRect;
}

export type Moment = number | ((leaf: Leaf, index: number) => number);

export interface Timing {
	/** Start, in seconds after the slide comes up. */
	at?: Moment;
	duration?: number;
	easing?: string;
}

export type Side = "left" | "right" | "top" | "bottom";

export type Choreography = (scene: Scene) => void;

/** Start times that step through a selection in its order. */
export function stagger(start: number, step: number): Moment {
	return (_leaf, index) => start + index * step;
}

const SETTLE = "cubic-bezier(0.16, 1, 0.3, 1)";
const OVERSHOOT = "cubic-bezier(0.34, 1.45, 0.64, 1)";

function parseColor(value: string | null): string | null {
	const match = value?.match(/rgb\(\s*([\d.]+)%,\s*([\d.]+)%,\s*([\d.]+)%\s*\)/);
	if (!match) return null;
	return (
		"#" +
		match
			.slice(1)
			.map((channel) =>
				Math.round(Number(channel) * 2.55)
					.toString(16)
					.padStart(2, "0"),
			)
			.join("")
	);
}

function channels(color: string): number[] {
	return [1, 3, 5].map((start) => parseInt(color.slice(start, start + 2), 16));
}

/** Whether two #rrggbb colors are the same up to export rounding. */
export function sameColor(a: string | null, b: string): boolean {
	if (!a) return false;
	const other = channels(b);
	return channels(a).every((channel, index) => Math.abs(channel - (other[index] ?? 0)) <= 6);
}

function isWord(element: Element): boolean {
	return (
		element.localName === "g" &&
		element.children.length > 0 &&
		Array.from(element.children).every((child) => child.localName === "use")
	);
}

function reference(use: Element): Element | null {
	const target = use.getAttribute("xlink:href") ?? use.getAttribute("href");
	return target?.startsWith("#") ? use.ownerDocument.getElementById(target.slice(1)) : null;
}

export class Selection {
	constructor(
		private readonly scene: Scene,
		readonly leaves: readonly Leaf[],
	) {}

	get length(): number {
		return this.leaves.length;
	}

	get box(): Box {
		return union(this.leaves.map((leaf) => leaf.box));
	}

	where(test: (leaf: Leaf) => boolean): Selection {
		return new Selection(this.scene, this.leaves.filter(test));
	}

	/** Leaves whose center lies in the box. */
	within(box: Box, margin = 0): Selection {
		return this.where((leaf) => contains(box, center(leaf.box), margin));
	}

	filled(...colors: string[]): Selection {
		return this.where((leaf) => colors.some((color) => sameColor(leaf.fill, color)));
	}

	stroked(...colors: string[]): Selection {
		return this.where((leaf) => colors.some((color) => sameColor(leaf.stroke, color)));
	}

	texts(): Selection {
		return this.where((leaf) => leaf.text);
	}

	shapes(): Selection {
		return this.where((leaf) => !leaf.text);
	}

	/** Stroked leaves without a fill. */
	lines(): Selection {
		return this.where((leaf) => !leaf.text && leaf.fill === null && leaf.stroke !== null);
	}

	without(other: Selection): Selection {
		const excluded = new Set(other.leaves);
		return this.where((leaf) => !excluded.has(leaf));
	}

	sorted(key: (leaf: Leaf) => number): Selection {
		return new Selection(
			this.scene,
			[...this.leaves].sort((a, b) => key(a) - key(b)),
		);
	}

	/** Splits the selection where consecutive keys are more than `gap` apart. */
	clusters(key: (leaf: Leaf) => number, gap: number): Selection[] {
		const groups: Leaf[][] = [];
		let previous = Number.NEGATIVE_INFINITY;
		for (const leaf of this.sorted(key).leaves) {
			const value = key(leaf);
			const last = groups[groups.length - 1];
			if (last && value - previous <= gap) last.push(leaf);
			else groups.push([leaf]);
			previous = value;
		}
		return groups.map((group) => new Selection(this.scene, group));
	}

	/** Lines of leaves from top to bottom. */
	rows(gap = 3): Selection[] {
		return this.clusters((leaf) => center(leaf.box).y, gap);
	}

	fade(timing: Timing = {}): this {
		this.scene.animate(this.leaves, timing, 0.4, SETTLE, () => [{ opacity: 0 }, { opacity: 1 }]);
		return this;
	}

	/** Fades in while moving `distance` page units into place. */
	rise(timing: Timing & { distance?: number; from?: Side } = {}): this {
		const distance = timing.distance ?? 3;
		const from = timing.from ?? "bottom";
		const offset = {
			x: from === "left" ? -distance : from === "right" ? distance : 0,
			y: from === "top" ? -distance : from === "bottom" ? distance : 0,
		};
		this.scene.animate(this.leaves, timing, 0.55, SETTLE, (leaf) => {
			const shift = this.scene.localVector(leaf, offset);
			return [
				{ opacity: 0, translate: `${shift.x}px ${shift.y}px` },
				{ opacity: 1, translate: "0px 0px" },
			];
		});
		return this;
	}

	/**
	 * Scales up from a point: each leaf from its own center, or the whole
	 * selection from its common center when `together` is set.
	 */
	pop(timing: Timing & { together?: boolean; turn?: number } = {}): this {
		const shared = timing.together ? center(this.box) : null;
		this.scene.animate(this.leaves, timing, 0.5, OVERSHOOT, (leaf) => {
			const transformOrigin = this.scene.localOrigin(leaf, shared ?? center(leaf.box));
			return [
				{ opacity: 0, scale: 0.4, rotate: `${-(timing.turn ?? 0)}deg`, transformOrigin },
				{ opacity: 1, offset: 0.6, transformOrigin },
				{ opacity: 1, scale: 1, rotate: "0deg", transformOrigin },
			];
		});
		return this;
	}

	/** Stretches out from one side, like a bar in a chart. */
	grow(timing: Timing & { from?: Side; together?: boolean } = {}): this {
		const from = timing.from ?? "left";
		const horizontal = from === "left" || from === "right";
		const shared = timing.together ? this.box : null;
		this.scene.animate(this.leaves, timing, 0.6, SETTLE, (leaf) => {
			const box = shared ?? leaf.box;
			const anchor = center(box);
			if (from === "left") anchor.x = box.x;
			if (from === "right") anchor.x = box.x + box.width;
			if (from === "top") anchor.y = box.y;
			if (from === "bottom") anchor.y = box.y + box.height;
			const transformOrigin = this.scene.localOrigin(leaf, anchor);
			return [
				{ scale: horizontal ? "0 1" : "1 0", transformOrigin },
				{ scale: "1 1", transformOrigin },
			];
		});
		return this;
	}

	/**
	 * Draws stroked leaves along their paths. A filled leaf, such as an arrow
	 * tip, appears when the line before it in the selection is complete.
	 */
	draw(timing: Timing & { reverse?: boolean } = {}): this {
		this.scene.draw(this.leaves, timing, timing.reverse ?? false);
		return this;
	}

	/** Uncovers the selection as one wipe that starts from `from`. */
	sweep(timing: Timing & { from?: Side } = {}): this {
		this.scene.sweep(this.leaves, timing, timing.from ?? "left", this.box);
		return this;
	}
}

/** A pen that moves along lines; other leaves can appear as it passes them. */
export class Trail {
	private readonly samples: { point: Point; time: number }[] = [];

	constructor(
		private readonly scene: Scene,
		private readonly legs: { leaf: Leaf; from: number; to: number }[],
	) {
		for (const leg of legs) {
			const points = scene.pointsAlong(leg.leaf, 96);
			points.forEach((point, index) => {
				const progress = index / Math.max(1, points.length - 1);
				this.samples.push({ point, time: leg.from + (leg.to - leg.from) * progress });
			});
		}
	}

	draw(): void {
		for (const leg of this.legs) {
			new Selection(this.scene, [leg.leaf]).draw({
				at: leg.from,
				duration: leg.to - leg.from,
				easing: "linear",
			});
		}
	}

	/** When the pen is nearest to the point. */
	at(point: Point): number {
		let best = 0;
		let distance = Number.POSITIVE_INFINITY;
		for (const sample of this.samples) {
			const current = Math.hypot(sample.point.x - point.x, sample.point.y - point.y);
			if (current < distance) {
				distance = current;
				best = sample.time;
			}
		}
		return best;
	}

	/** Start times that follow the pen, shifted by `lead` seconds. */
	pass(lead = 0): Moment {
		return (leaf) => Math.max(0, this.at(center(leaf.box)) + lead);
	}
}

export class Scene {
	/** The page in page units. */
	readonly page: Box;
	/** Every leaf except a backdrop that covers the page. */
	readonly all: Selection;

	private readonly unit: number;
	private readonly placements = new Map<Leaf, Placement>();
	private readonly claimed = new Set<Leaf>();
	private readonly cleanups: (() => void)[] = [];
	private animations: Animation[] = [];
	private masks = 0;

	/**
	 * `svg` must be in the document so that its geometry can be measured.
	 * `pageWidth` is the width of the page in the units choreographies use.
	 */
	constructor(
		private readonly svg: SVGSVGElement,
		pageWidth: number,
	) {
		const view = svg.viewBox.baseVal;
		this.unit = view.width / pageWidth;
		this.page = { x: 0, y: 0, width: pageWidth, height: view.height / this.unit };

		const elements: SVGGraphicsElement[] = [];
		this.collect(svg, elements);
		const toPage = svg.getScreenCTM()?.inverse() ?? new DOMMatrix();
		const frames = new Map<Element, DOMMatrix>();
		const leaves: Leaf[] = [];
		for (const source of elements) {
			const node = document.createElementNS(SVG_NS, "g");
			node.classList.add("leaf");
			source.replaceWith(node);
			node.append(source);

			const parent = node.parentElement ?? svg;
			let fromLocal = frames.get(parent);
			if (!fromLocal) {
				fromLocal = toPage.multiply(node.getScreenCTM() ?? new DOMMatrix());
				frames.set(parent, fromLocal);
			}
			const localBox = node.getBBox();
			const corners = [
				new DOMPoint(localBox.x, localBox.y),
				new DOMPoint(localBox.x + localBox.width, localBox.y + localBox.height),
			].map((corner) => corner.matrixTransform(fromLocal));
			const [a, b] = corners as [DOMPoint, DOMPoint];
			const box = {
				x: Math.min(a.x, b.x) / this.unit,
				y: Math.min(a.y, b.y) / this.unit,
				width: Math.abs(b.x - a.x) / this.unit,
				height: Math.abs(b.y - a.y) / this.unit,
			};
			if (box.width * box.height > 0.9 * this.page.width * this.page.height) continue;

			const text = isWord(source);
			const leaf: Leaf = {
				node,
				source,
				box,
				text,
				fill: parseColor(source.getAttribute("fill")),
				stroke: parseColor(source.getAttribute("stroke")),
				dashed: source.hasAttribute("stroke-dasharray"),
				index: leaves.length,
			};
			this.placements.set(leaf, { toLocal: fromLocal.inverse(), localBox });
			leaves.push(leaf);
		}
		this.all = new Selection(this, leaves);
	}

	/** Leaves that no effect has taken yet in the current run. */
	get rest(): Selection {
		return this.all.where((leaf) => !this.claimed.has(leaf));
	}

	pick(...leaves: Leaf[]): Selection {
		return new Selection(this, leaves);
	}

	/** A box given by its corners, for regions read off the page. */
	region(left: number, top: number, right: number, bottom: number): Box {
		return { x: left, y: top, width: right - left, height: bottom - top };
	}

	/**
	 * A pen that draws the lines one after another between `from` and `to`
	 * seconds, at constant speed.
	 */
	trail(lines: Selection, from: number, to: number): Trail {
		const lengths = lines.leaves.map((leaf) =>
			leaf.source instanceof SVGGeometryElement ? leaf.source.getTotalLength() : 0,
		);
		const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
		let start = from;
		const legs = lines.leaves.map((leaf, index) => {
			const end = start + ((to - from) * (lengths[index] ?? 0)) / total;
			const leg = { leaf, from: start, to: end };
			start = end;
			return leg;
		});
		return new Trail(this, legs);
	}

	play(choreography: Choreography): void {
		this.settle();
		choreography(this);
	}

	/** Ends every effect and shows the finished page. */
	settle(): void {
		for (const animation of this.animations) animation.cancel();
		for (const cleanup of this.cleanups.splice(0)) cleanup();
		this.animations = [];
		this.claimed.clear();
	}

	/** @internal */
	animate(
		leaves: readonly Leaf[],
		timing: Timing,
		duration: number,
		easing: string,
		keyframes: (leaf: Leaf) => Keyframe[],
	): void {
		this.take(leaves).forEach((leaf, index) => {
			this.start(leaf.node, keyframes(leaf), {
				at: this.moment(timing.at, leaf, index),
				duration: timing.duration ?? duration,
				easing: timing.easing ?? easing,
			});
		});
	}

	/** @internal */
	draw(leaves: readonly Leaf[], timing: Timing, reverse: boolean): void {
		const duration = timing.duration ?? 0.6;
		const easing = timing.easing ?? "cubic-bezier(0.65, 0, 0.35, 1)";
		let end = 0;
		this.take(leaves).forEach((leaf, index) => {
			const stroked = leaf.fill === null && leaf.source instanceof SVGGeometryElement;
			if (!stroked) {
				// An arrow tip or a label: it follows the line drawn before it.
				const at = index === 0 ? this.moment(timing.at, leaf, index) : end - 0.12;
				this.start(leaf.node, [{ opacity: 0 }, { opacity: 1 }], {
					at: Math.max(0, at),
					duration: 0.2,
					easing: "ease-out",
				});
				return;
			}
			const at = this.moment(timing.at, leaf, index);
			end = at + duration;

			// The line is revealed through a mask that holds a solid copy of it,
			// so a dashed line keeps its dashes while it is drawn.
			const placement = this.placement(leaf);
			const mask = document.createElementNS(SVG_NS, "mask");
			const pen = leaf.source.cloneNode(false) as SVGGeometryElement;
			const width = Number(leaf.source.getAttribute("stroke-width") ?? 1);
			const margin = 4 * this.unit;
			mask.id = `pen-${this.masks++}`;
			mask.setAttribute("maskUnits", "userSpaceOnUse");
			mask.setAttribute("x", String(placement.localBox.x - margin));
			mask.setAttribute("y", String(placement.localBox.y - margin));
			mask.setAttribute("width", String(placement.localBox.width + 2 * margin));
			mask.setAttribute("height", String(placement.localBox.height + 2 * margin));
			pen.setAttribute("stroke", "#fff");
			pen.setAttribute("stroke-opacity", "1");
			pen.setAttribute("stroke-width", String(width + 2));
			pen.setAttribute("stroke-linecap", "butt");
			pen.setAttribute("pathLength", "1");
			// The gap is longer than the path, so no second dash starts at its end.
			pen.setAttribute("stroke-dasharray", "1 2");
			mask.append(pen);
			leaf.node.before(mask);
			leaf.node.setAttribute("mask", `url(#${mask.id})`);
			const release = () => {
				leaf.node.removeAttribute("mask");
				mask.remove();
			};
			this.cleanups.push(release);
			this.start(pen, [{ strokeDashoffset: reverse ? -1 : 1 }, { strokeDashoffset: 0 }], {
				at,
				duration,
				easing,
			}).finished.then(release, () => {});
		});
	}

	/** @internal */
	sweep(leaves: readonly Leaf[], timing: Timing, from: Side, span: Box): void {
		const duration = timing.duration ?? 0.7;
		const horizontal = from === "left" || from === "right";
		const forward = from === "left" || from === "top";
		const start = horizontal ? span.x : span.y;
		const extent = (horizontal ? span.width : span.height) || 1;
		// The wipe slows toward its end: this is when its edge reaches a
		// fraction of the span.
		const reach = (fraction: number) => 1 - Math.sqrt(1 - Math.min(1, Math.max(0, fraction)));
		const margin = 4 * this.unit;
		// Insets run top, right, bottom, left. Before the wipe arrives, the side
		// opposite to its start closes the leaf completely.
		const sides: Side[] = ["top", "right", "bottom", "left"];
		const open = sides.map(() => `${-margin}px`);
		const closed = open.map((inset, index) =>
			index === (sides.indexOf(from) + 2) % 4 ? "100%" : inset,
		);

		this.take(leaves).forEach((leaf, index) => {
			const low = ((horizontal ? leaf.box.x : leaf.box.y) - start) / extent;
			const high = low + (horizontal ? leaf.box.width : leaf.box.height) / extent;
			const enter = reach(forward ? low : 1 - high);
			const leave = reach(forward ? high : 1 - low);
			const at = this.moment(timing.at, leaf, index) + enter * duration;
			if ((horizontal ? leaf.box.width : leaf.box.height) < 2) {
				this.start(leaf.node, [{ opacity: 0 }, { opacity: 1 }], {
					at,
					duration: 0.12,
					easing: "ease-out",
				});
				return;
			}
			this.start(
				leaf.node,
				[
					{ clipPath: `inset(${closed.join(" ")})`, opacity: 0 },
					{ clipPath: `inset(${closed.join(" ")})`, opacity: 1, offset: 0.01 },
					{ clipPath: `inset(${open.join(" ")})`, opacity: 1 },
				],
				{ at, duration: Math.max(0.05, (leave - enter) * duration), easing: "linear" },
			);
		});
	}

	/** @internal Points along a stroked leaf, in page units. */
	pointsAlong(leaf: Leaf, count: number): Point[] {
		const path = leaf.source;
		if (!(path instanceof SVGGeometryElement)) return [center(leaf.box)];
		const toPage = (this.svg.getScreenCTM()?.inverse() ?? new DOMMatrix()).multiply(
			path.getScreenCTM() ?? new DOMMatrix(),
		);
		const length = path.getTotalLength();
		return Array.from({ length: count }, (_, index) => {
			const point = path.getPointAtLength((length * index) / (count - 1)).matrixTransform(toPage);
			return { x: point.x / this.unit, y: point.y / this.unit };
		});
	}

	/** @internal A displacement in page units, in the leaf's own coordinates. */
	localVector(leaf: Leaf, vector: Point): Point {
		const { toLocal } = this.placement(leaf);
		return {
			x: (toLocal.a * vector.x + toLocal.c * vector.y) * this.unit,
			y: (toLocal.b * vector.x + toLocal.d * vector.y) * this.unit,
		};
	}

	/** @internal A page point as a transform origin of the leaf. */
	localOrigin(leaf: Leaf, point: Point): string {
		const { toLocal, localBox } = this.placement(leaf);
		const local = new DOMPoint(point.x * this.unit, point.y * this.unit).matrixTransform(toLocal);
		return `${local.x - localBox.x}px ${local.y - localBox.y}px`;
	}

	private placement(leaf: Leaf): Placement {
		const placement = this.placements.get(leaf);
		if (!placement) throw new Error("The leaf belongs to another scene.");
		return placement;
	}

	private moment(at: Moment | undefined, leaf: Leaf, index: number): number {
		return typeof at === "function" ? at(leaf, index) : (at ?? 0);
	}

	/** Claims the leaves that no earlier effect has taken. */
	private take(leaves: readonly Leaf[]): Leaf[] {
		const free = leaves.filter((leaf) => !this.claimed.has(leaf));
		for (const leaf of free) this.claimed.add(leaf);
		return free;
	}

	private start(
		target: Element,
		keyframes: Keyframe[],
		timing: { at: number; duration: number; easing: string },
	): Animation {
		const animation = target.animate(keyframes, {
			delay: timing.at * 1000,
			duration: timing.duration * 1000,
			easing: timing.easing,
			fill: "backwards",
		});
		this.animations.push(animation);
		return animation;
	}

	/**
	 * Gathers the drawn elements in paint order. A figure that the page
	 * includes by reference is expanded in place so that its parts are leaves.
	 */
	private collect(parent: Element, out: SVGGraphicsElement[]): void {
		for (const child of Array.from(parent.children)) {
			if (child.localName === "defs" || !(child instanceof SVGGraphicsElement)) continue;
			const atomic = child.hasAttribute("mask") || child.hasAttribute("filter");
			if (child.localName === "use" && !atomic) {
				const figure = reference(child);
				if (figure?.localName === "g") {
					const group = document.createElementNS(SVG_NS, "g");
					const transform = child.getAttribute("transform");
					if (transform) group.setAttribute("transform", transform);
					child.replaceWith(group);
					group.append(figure);
					this.collect(group, out);
					continue;
				}
			}
			if (child.localName === "g" && !atomic && !isWord(child)) this.collect(child, out);
			else out.push(child);
		}
	}
}
