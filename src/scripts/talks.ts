// Behavior of the talks desktop: folder windows that open, move, and close,
// their taskbar buttons, the Start menu, and the clock.

const desktop = document.querySelector<HTMLElement>("[data-desktop]");
const windows = Array.from(document.querySelectorAll<HTMLElement>("[data-window]"));
const start = document.querySelector<HTMLButtonElement>("[data-start]");
const startMenu = document.querySelector<HTMLElement>("[data-start-menu]");
const clock = document.querySelector<HTMLTimeElement>("[data-clock]");

const taskOf = (win: HTMLElement) =>
	document.querySelector<HTMLButtonElement>(`[data-task="${win.id}"]`);

let front = 0;

/** Brings `win` to the front; with null, no window is in front. */
function activate(win: HTMLElement | null): void {
	for (const other of windows) {
		other.classList.toggle("is-active", other === win);
		taskOf(other)?.setAttribute("aria-pressed", String(other === win));
	}
	if (win) win.style.zIndex = String(++front);
}

function show(win: HTMLElement): void {
	const task = taskOf(win);
	win.hidden = false;
	if (task) task.hidden = false;
	activate(win);
	history.replaceState(null, "", `#${win.id}`);
}

function minimize(win: HTMLElement): void {
	win.hidden = true;
	activate(null);
}

function close(win: HTMLElement): void {
	const task = taskOf(win);
	minimize(win);
	if (task) task.hidden = true;
	win.classList.remove("is-maximized");
	win.style.removeProperty("--x");
	win.style.removeProperty("--y");
	history.replaceState(null, "", location.pathname);
}

function toggleMaximized(win: HTMLElement): void {
	const maximized = win.classList.toggle("is-maximized");
	win
		.querySelector("[data-maximize]")
		?.setAttribute("aria-label", maximized ? "Restore" : "Maximize");
}

/** Lets the title bar carry the window around, keeping part of it in reach. */
function makeMovable(win: HTMLElement, title: HTMLElement): void {
	const REACH = 48;
	title.addEventListener("pointerdown", (event) => {
		const onButton = event.target instanceof Element && event.target.closest("button");
		if (!desktop || event.button !== 0 || onButton || win.classList.contains("is-maximized")) return;
		const area = desktop.getBoundingClientRect();
		const box = win.getBoundingClientRect();
		const grip = { x: event.clientX - box.left, y: event.clientY - box.top };

		const move = (to: PointerEvent) => {
			const x = Math.min(area.width - REACH, Math.max(REACH - box.width, to.clientX - grip.x - area.left));
			const y = Math.min(area.height - title.offsetHeight, Math.max(0, to.clientY - grip.y - area.top));
			win.style.setProperty("--x", `${x}px`);
			win.style.setProperty("--y", `${y}px`);
		};
		title.setPointerCapture(event.pointerId);
		title.addEventListener("pointermove", move);
		title.addEventListener(
			"lostpointercapture",
			() => title.removeEventListener("pointermove", move),
			{ once: true },
		);
	});
}

for (const win of windows) {
	const title = win.querySelector<HTMLElement>("[data-title]");
	const status = win.querySelector<HTMLElement>("[data-status]");
	const files = win.querySelector<HTMLElement>("[data-files]");

	win.addEventListener("pointerdown", () => activate(win));
	win.querySelector("[data-minimize]")?.addEventListener("click", () => minimize(win));
	win.querySelector("[data-maximize]")?.addEventListener("click", () => toggleMaximized(win));
	win.querySelector("[data-close]")?.addEventListener("click", () => close(win));
	if (title) {
		makeMovable(win, title);
		title.addEventListener("dblclick", (event) => {
			if (event.target instanceof Element && !event.target.closest("button")) toggleMaximized(win);
		});
	}

	// The status bar describes the file under the pointer or the focus.
	const describe = (event: Event) => {
		const file = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-about]") : null;
		if (status) status.textContent = file?.dataset["about"] ?? "";
	};
	files?.addEventListener("pointerover", describe);
	files?.addEventListener("focusin", describe);
	files?.addEventListener("pointerleave", describe);
	files?.addEventListener("focusout", () => {
		if (status) status.textContent = "";
	});

	taskOf(win)?.addEventListener("click", () => {
		if (win.hidden || !win.classList.contains("is-active")) show(win);
		else minimize(win);
	});
}

function setStartMenu(open: boolean): void {
	if (!start || !startMenu) return;
	startMenu.hidden = !open;
	start.setAttribute("aria-expanded", String(open));
}

start?.addEventListener("click", () => setStartMenu(Boolean(startMenu?.hidden)));

document.addEventListener("click", (event) => {
	if (!(event.target instanceof Element)) return;
	const opener = event.target.closest<HTMLElement>("[data-open]");
	const win = opener && document.getElementById(opener.dataset["open"] ?? "");
	if (win) {
		event.preventDefault();
		show(win);
	}
	if (!event.target.closest("[data-start]")) setStartMenu(false);
});

document.addEventListener("keydown", (event) => {
	if (event.key !== "Escape" || !startMenu || startMenu.hidden) return;
	setStartMenu(false);
	start?.focus();
});

if (clock) {
	const format = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
	const tick = () => {
		const now = new Date();
		clock.dateTime = now.toISOString();
		clock.textContent = format.format(now);
		window.setTimeout(tick, 60_000 - (now.getTime() % 60_000));
	};
	tick();
}

// An address such as /talks#2026 opens that folder.
const addressed = document.getElementById(decodeURIComponent(location.hash.slice(1)));
if (addressed && windows.includes(addressed)) show(addressed);
