// The slide menu: a launcher-style dialog that lists the slides, filters
// them while the presenter types, and opens the chosen one. The markup is
// rendered by SlideMenu.astro; this module gives it its behavior.

export interface MenuHost {
	/** Index of the slide on stage. */
	current(): number;
	open(index: number): void;
	toggleFullscreen(): void;
}

export interface Menu {
	readonly open: boolean;
	toggle(): void;
}

const PAGE = 6;

export function attachMenu(dialog: HTMLDialogElement, host: MenuHost): Menu {
	const search = dialog.querySelector<HTMLInputElement>("[data-menu-search]");
	const list = dialog.querySelector<HTMLElement>("[data-menu-list]");
	const empty = dialog.querySelector<HTMLElement>("[data-menu-empty]");
	const position = dialog.querySelector<HTMLElement>("[data-menu-position]");
	const fullscreen = dialog.querySelector<HTMLButtonElement>("[data-menu-fullscreen]");
	const fullscreenLabel = dialog.querySelector<HTMLElement>("[data-menu-fullscreen-label]");
	const options = Array.from(dialog.querySelectorAll<HTMLElement>("[data-menu-option]"));
	if (!search || !list) throw new Error("The slide menu is incomplete.");

	const shown = () => options.filter((option) => !option.hidden);
	const selected = () => shown().find((option) => option.getAttribute("aria-selected") === "true");

	function select(option: HTMLElement | undefined, reveal = true): void {
		for (const other of options) other.setAttribute("aria-selected", String(other === option));
		if (option) search?.setAttribute("aria-activedescendant", option.id);
		else search?.removeAttribute("aria-activedescendant");
		if (reveal) option?.scrollIntoView({ block: "nearest" });
	}

	function move(step: number): void {
		const visible = shown();
		const current = selected();
		const from = current ? visible.indexOf(current) : -1;
		select(visible[Math.min(visible.length - 1, Math.max(0, from + step))]);
	}

	function filter(): void {
		const query = search?.value.trim().toLowerCase() ?? "";
		for (const option of options) {
			option.hidden = !(option.dataset["menuOption"] ?? "").includes(query);
		}
		const visible = shown();
		if (empty) empty.hidden = visible.length > 0;
		select(visible[0]);
	}

	function activate(option: HTMLElement | undefined): void {
		if (!option) return;
		dialog.close();
		host.open(Number(option.dataset["index"]));
	}

	function show(): void {
		const current = options[host.current()];
		search!.value = "";
		filter();
		for (const option of options) {
			if (option === current) option.setAttribute("aria-current", "true");
			else option.removeAttribute("aria-current");
		}
		if (position) position.textContent = `${host.current() + 1} / ${options.length}`;
		dialog.showModal();
		select(current, false);
		current?.scrollIntoView({ block: "center" });
		search!.focus();
	}

	search.addEventListener("input", filter);
	search.addEventListener("keydown", (event) => {
		if (event.key === "ArrowDown") move(1);
		else if (event.key === "ArrowUp") move(-1);
		else if (event.key === "PageDown") move(PAGE);
		else if (event.key === "PageUp") move(-PAGE);
		else if (event.key === "Enter") activate(selected());
		else return;
		// The key is spent here: it must not also move the deck once the
		// menu has closed.
		event.preventDefault();
		event.stopPropagation();
	});

	const optionAt = (event: Event) =>
		event.target instanceof Element
			? (event.target.closest<HTMLElement>("[data-menu-option]") ?? undefined)
			: undefined;
	list.addEventListener("click", (event) => activate(optionAt(event)));
	list.addEventListener("pointermove", (event) => {
		const option = optionAt(event);
		if (option && option !== selected()) select(option, false);
	});

	// A click on the backdrop lands on the dialog itself.
	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});

	fullscreen?.addEventListener("click", () => host.toggleFullscreen());
	document.addEventListener("fullscreenchange", () => {
		const active = document.fullscreenElement !== null;
		fullscreen?.setAttribute("aria-pressed", String(active));
		if (fullscreenLabel) fullscreenLabel.textContent = active ? "Exit full screen" : "Full screen";
	});

	return {
		get open() {
			return dialog.open;
		},
		toggle() {
			if (dialog.open) dialog.close();
			else show();
		},
	};
}
