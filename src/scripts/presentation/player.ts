import { attachMenu } from "./menu";
import { Scene, type Choreography } from "./scene";

export interface Slide {
	title: string;
	choreography: Choreography;
}

export interface Deck {
	/** Folder with one SVG per page, named 01.svg, 02.svg, and so on. */
	pages: string;
	/** Width of a page in the units that the choreographies use. */
	pageWidth: number;
	slides: readonly Slide[];
}

const FORWARD = new Set(["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"]);
const BACK = new Set(["ArrowLeft", "ArrowUp", "PageUp", "Backspace"]);
const SWIPE = 40;
const IDLE = 2000;

/**
 * Shows the deck in `stage`, one page at a time. A slide plays its
 * choreography when the talk moves forward to it; going back shows the
 * finished slide. A right click, Win+Space, or "/" opens the slide menu.
 */
export function present(
	stage: HTMLElement,
	deck: Deck,
	menuDialog: HTMLDialogElement | null = null,
): void {
	const count = deck.slides.length;
	const still =
		window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
		new URLSearchParams(location.search).has("still");
	const pages = new Map<number, Promise<SVGSVGElement>>();
	const scenes = new Map<number, Scene>();
	let current = -1;
	let request = 0;

	function load(index: number): Promise<SVGSVGElement> {
		let page = pages.get(index);
		if (!page) {
			const name = String(index + 1).padStart(2, "0");
			page = fetch(`${deck.pages}/${name}.svg`)
				.then((response) => {
					if (!response.ok) throw new Error(`Slide ${name} is not available.`);
					return response.text();
				})
				.then((source) => {
					const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
					const svg = document.importNode(parsed.documentElement, true);
					if (!(svg instanceof SVGSVGElement)) throw new Error(`Slide ${name} is not an SVG.`);
					svg.removeAttribute("width");
					svg.removeAttribute("height");
					svg.setAttribute("aria-hidden", "true");
					return svg;
				});
			pages.set(index, page);
		}
		return page;
	}

	async function show(index: number, animated: boolean): Promise<void> {
		const target = Math.min(count - 1, Math.max(0, index));
		const slide = deck.slides[target];
		if (target === current || !slide) return;
		const ticket = ++request;
		const svg = await load(target);
		if (ticket !== request) return;

		scenes.get(current)?.settle();
		stage.replaceChildren(svg);
		current = target;
		let scene = scenes.get(target);
		if (!scene) {
			scene = new Scene(svg, deck.pageWidth);
			scenes.set(target, scene);
		}
		if (animated && !still) scene.play(slide.choreography);

		stage.setAttribute("aria-label", `Slide ${target + 1} of ${count}: ${slide.title}`);
		history.replaceState(null, "", `#${target + 1}`);
	}

	function fromAddress(): number {
		const page = Number.parseInt(location.hash.slice(1), 10);
		return Number.isNaN(page) ? 0 : page - 1;
	}

	function toggleFullscreen(): void {
		if (document.fullscreenElement) void document.exitFullscreen();
		else void document.documentElement.requestFullscreen();
	}

	const menu = menuDialog
		? attachMenu(menuDialog, {
				current: () => current,
				open: (index) => void show(index, true),
				toggleFullscreen,
			})
		: null;
	window.addEventListener("contextmenu", (event) => {
		if (!menu) return;
		event.preventDefault();
		menu.toggle();
	});

	window.addEventListener("keydown", (event) => {
		if (menu) {
			const launcher = event.metaKey && event.code === "Space";
			if (launcher || (event.key === "/" && !menu.open)) {
				event.preventDefault();
				menu.toggle();
				return;
			}
			// While the menu is open, the keyboard belongs to it.
			if (menu.open) return;
		}
		if (event.metaKey || event.ctrlKey || event.altKey) return;
		if (FORWARD.has(event.key)) void show(current + 1, true);
		else if (BACK.has(event.key)) void show(current - 1, false);
		else if (event.key === "Home") void show(0, true);
		else if (event.key === "End") void show(count - 1, true);
		else if (event.key === "f" || event.key === "F") toggleFullscreen();
		else return;
		event.preventDefault();
	});

	// A swipe moves in its direction. A tap moves forward, or back when it
	// lands on the left third of the stage.
	let pressedAt: number | null = null;
	stage.addEventListener("pointerdown", (event) => {
		if (event.button === 0) pressedAt = event.clientX;
	});
	stage.addEventListener("pointerup", (event) => {
		if (pressedAt === null) return;
		const travel = event.clientX - pressedAt;
		pressedAt = null;
		const forward =
			Math.abs(travel) > SWIPE ? travel < 0 : event.clientX > stage.clientWidth / 3;
		void show(current + (forward ? 1 : -1), forward);
	});

	// The pointer hides while it rests, so it does not sit on a slide.
	let idle = 0;
	window.addEventListener("pointermove", () => {
		stage.classList.remove("is-idle");
		window.clearTimeout(idle);
		idle = window.setTimeout(() => stage.classList.add("is-idle"), IDLE);
	});

	window.addEventListener("hashchange", () => void show(fromAddress(), true));

	void show(fromAddress(), true).then(async () => {
		// Fetch the rest of the deck ahead of the talk.
		for (let index = 0; index < count; index++) await load(index);
	});
}
