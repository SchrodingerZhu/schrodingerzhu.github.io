type Vertex = [number, number, number];
type Edge = [number, number];

interface Solid {
	vertices: Vertex[];
	edges: Edge[];
}

const helloLine = document.querySelector<HTMLElement>("#hello-line");
const nameLine = document.querySelector<HTMLElement>("#name-line");
const cursor = document.querySelector<HTMLElement>("#typing-cursor");
const scrollCue = document.querySelector<HTMLElement>("#scroll-cue");
const mission = document.querySelector<HTMLElement>("#mission");
const missionCopy = document.querySelector<HTMLElement>("#mission-copy");
const missionText = document.querySelector<HTMLElement>("#mission-text");
const missionCursor = document.querySelector<HTMLElement>("#mission-cursor");
const cvScroll = document.querySelector<HTMLElement>("#cv-scroll");
const cvEmail = document.querySelector<HTMLAnchorElement>("#cv-email");
const reduceMotion = window.matchMedia(
	"(prefers-reduced-motion: reduce)",
).matches || new URLSearchParams(location.search).has("still");
document.body.classList.toggle("reduce-motion", reduceMotion);

const obfuscatedEmail = "(λ xyz . z@y.x) edu rochester yifanzhu";
const emailTerms = ["edu", "rochester", "yifanzhu"];
const decipherGlyphs = "λxyz01@.¬⊢∀∃";
let emailDecodeTimer = 0;
let emailDecodeFrame = 0;

function emailAddress(): string | null {
	const [domain, institution, user] = emailTerms;
	if (!domain || !institution || !user) return null;
	return `${user}@${institution}.${domain}`;
}

function stopEmailDecipher() {
	window.clearTimeout(emailDecodeTimer);
	window.cancelAnimationFrame(emailDecodeFrame);
	emailDecodeTimer = 0;
	emailDecodeFrame = 0;
}

function finishEmailDecipher(address: string) {
	if (!cvEmail) return;
	cvEmail.textContent = address;
	cvEmail.href = `mailto:${address}`;
	cvEmail.classList.remove("is-deciphering");
}

function revealEmail() {
	if (!cvEmail) return;
	const address = emailAddress();
	const [domain, institution, user] = emailTerms;
	if (!address || !domain || !institution || !user) return;

	stopEmailDecipher();
	cvEmail.removeAttribute("href");
	cvEmail.classList.add("is-deciphering");

	if (reduceMotion) {
		finishEmailDecipher(address);
		return;
	}

	cvEmail.textContent = `${user} @ ${institution} . ${domain}`;
	emailDecodeTimer = window.setTimeout(() => {
		const startedAt = performance.now();
		const decipher = (now: number) => {
			const resolved = Math.min(
				address.length,
				Math.floor((now - startedAt) / 38),
			);
			cvEmail.textContent = Array.from(address, (character, index) => {
				if (index < resolved || character === "@" || character === ".") {
					return character;
				}
				const glyphIndex = Math.floor(now / 44 + index * 3) % decipherGlyphs.length;
				return decipherGlyphs[glyphIndex] ?? "λ";
			}).join("");

			if (resolved < address.length) {
				emailDecodeFrame = window.requestAnimationFrame(decipher);
			} else {
				finishEmailDecipher(address);
			}
		};
		emailDecodeFrame = window.requestAnimationFrame(decipher);
	}, 280);
}

function concealEmail() {
	if (!cvEmail) return;
	stopEmailDecipher();
	cvEmail.textContent = obfuscatedEmail;
	cvEmail.removeAttribute("href");
	cvEmail.classList.remove("is-deciphering");
}

cvEmail?.addEventListener("mouseenter", revealEmail);
cvEmail?.addEventListener("mouseleave", concealEmail);
cvEmail?.addEventListener("focus", revealEmail);
cvEmail?.addEventListener("blur", concealEmail);
concealEmail();

const lines = [
	{ element: helloLine, text: "Hello," },
	{ element: nameLine, text: "This is Schrodinger ZHU Yifan." },
];

function finishTyping() {
	cursor?.classList.add("is-finished");
	scrollCue?.classList.add("is-visible");
	scrollCue?.setAttribute("tabindex", "0");
}

function typeIntroduction() {
	if (!helloLine || !nameLine || !cursor || !scrollCue) return;

	if (reduceMotion) {
		helloLine.textContent = lines[0]?.text ?? "";
		nameLine.textContent = lines[1]?.text ?? "";
		nameLine.append(cursor);
		finishTyping();
		return;
	}

	let lineIndex = 0;
	let characterIndex = 0;
	helloLine.append(cursor);

	const typeNext = () => {
		const line = lines[lineIndex];
		if (!line?.element) {
			finishTyping();
			return;
		}

		const character = line.text[characterIndex];
		if (character !== undefined) {
			line.element.insertBefore(document.createTextNode(character), cursor);
			characterIndex += 1;
			const pause = character === "," || character === "." ? 240 : 58;
			window.setTimeout(typeNext, pause);
			return;
		}

		lineIndex += 1;
		characterIndex = 0;
		const nextLine = lines[lineIndex];
		if (nextLine?.element) {
			nextLine.element.append(cursor);
			window.setTimeout(typeNext, 360);
		} else {
			finishTyping();
		}
	};

	window.setTimeout(typeNext, 520);
}

const signs = [-1, 1];

const tetrahedron: Vertex[] = [
	[1, 1, 1],
	[1, -1, -1],
	[-1, 1, -1],
	[-1, -1, 1],
];

const cube: Vertex[] = signs.flatMap((x) =>
	signs.flatMap((y) => signs.map((z) => [x, y, z] as Vertex)),
);

const octahedron: Vertex[] = [
	[1, 0, 0],
	[-1, 0, 0],
	[0, 1, 0],
	[0, -1, 0],
	[0, 0, 1],
	[0, 0, -1],
];

const phi = (1 + Math.sqrt(5)) / 2;
const inversePhi = 1 / phi;

const icosahedron: Vertex[] = [
	...signs.flatMap((a) =>
		signs.map((b) => [0, a, b * phi] as Vertex),
	),
	...signs.flatMap((a) =>
		signs.map((b) => [a, b * phi, 0] as Vertex),
	),
	...signs.flatMap((a) =>
		signs.map((b) => [a * phi, 0, b] as Vertex),
	),
];

const dodecahedron: Vertex[] = [
	...cube,
	...signs.flatMap((a) =>
		signs.map((b) => [0, a * inversePhi, b * phi] as Vertex),
	),
	...signs.flatMap((a) =>
		signs.map((b) => [a * inversePhi, b * phi, 0] as Vertex),
	),
	...signs.flatMap((a) =>
		signs.map((b) => [a * phi, 0, b * inversePhi] as Vertex),
	),
];

function edgesFor(vertices: Vertex[]): Edge[] {
	let shortest = Number.POSITIVE_INFINITY;
	const distances: Array<{ edge: Edge; distance: number }> = [];

	for (let first = 0; first < vertices.length; first += 1) {
		for (let second = first + 1; second < vertices.length; second += 1) {
			const a = vertices[first];
			const b = vertices[second];
			if (!a || !b) continue;
			const distance = Math.hypot(
				a[0] - b[0],
				a[1] - b[1],
				a[2] - b[2],
			);
			if (distance > 0.001) shortest = Math.min(shortest, distance);
			distances.push({ edge: [first, second], distance });
		}
	}

	return distances
		.filter(({ distance }) => distance <= shortest * 1.015)
		.map(({ edge }) => edge);
}

const solids: Solid[] = [
	tetrahedron,
	cube,
	octahedron,
	dodecahedron,
	icosahedron,
].map((vertices) => ({ vertices, edges: edgesFor(vertices) }));

const solidsCanvas =
	document.querySelector<HTMLCanvasElement>("#platonic-solids");
const solidsContext = solidsCanvas?.getContext("2d");

function rotate([x, y, z]: Vertex, angleX: number, angleY: number): Vertex {
	const cosX = Math.cos(angleX);
	const sinX = Math.sin(angleX);
	const y1 = y * cosX - z * sinX;
	const z1 = y * sinX + z * cosX;
	const cosY = Math.cos(angleY);
	const sinY = Math.sin(angleY);
	return [
		x * cosY + z1 * sinY,
		y1,
		-x * sinY + z1 * cosY,
	];
}

function sizeSolidsCanvas() {
	if (!solidsCanvas || !solidsContext) return;
	const bounds = solidsCanvas.getBoundingClientRect();
	const ratio = Math.min(window.devicePixelRatio || 1, 2);
	solidsCanvas.width = Math.round(bounds.width * ratio);
	solidsCanvas.height = Math.round(bounds.height * ratio);
	solidsContext.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function drawSolids(now: number) {
	requestAnimationFrame(drawSolids);
	if (!solidsCanvas || !solidsContext) return;

	const width = solidsCanvas.clientWidth;
	const height = solidsCanvas.clientHeight;
	solidsContext.clearRect(0, 0, width, height);
	solidsContext.strokeStyle = "rgba(0, 0, 0, 0.72)";
	solidsContext.lineWidth = 1;
	solidsContext.lineCap = "round";

	for (let index = 0; index < solids.length; index += 1) {
		const solid = solids[index];
		if (!solid) continue;
		const centerX = ((index + 0.5) / solids.length) * width;
		const centerY = height / 2;
		const scale = Math.min(14, width / solids.length / 4.6);
		const angle = now * (0.00022 + index * 0.000018);
		const points = solid.vertices.map((vertex) => {
			const [x, y, z] = rotate(vertex, angle * 0.83, angle);
			const perspective = 3.8 / (3.8 - z * 0.34);
			return {
				x: centerX + x * scale * perspective,
				y: centerY + y * scale * perspective,
			};
		});

		solidsContext.beginPath();
		for (const [first, second] of solid.edges) {
			const a = points[first];
			const b = points[second];
			if (!a || !b) continue;
			solidsContext.moveTo(a.x, a.y);
			solidsContext.lineTo(b.x, b.y);
		}
		solidsContext.stroke();
	}
}

const missionSentence =
	"Building compiler techniques for AI and ultimately for Humanity";
let missionStarted = false;
let cvReady = false;

function resetCvScroll() {
	if (!cvScroll) return;
	cvScroll.scrollTop = 0;
	syncMissionScroll();
}

function syncMissionScroll() {
	if (!missionCopy || !cvScroll) return;
	missionCopy.style.setProperty("--mission-scroll-y", `${-cvScroll.scrollTop}px`);
}

function trackMissionCursor() {
	if (!missionCopy) return;
	if (cvReady) {
		missionCopy.style.removeProperty("--mission-track-x");
		return;
	}

	const visibleWidth = missionCopy.getBoundingClientRect().width;
	const cursorRightAtCenter = window.innerWidth / 2 - visibleWidth / 2 + missionCopy.scrollWidth;
	const viewportInset = Math.max(16, window.innerWidth * 0.04);
	const shift = Math.min(0, window.innerWidth - viewportInset - cursorRightAtCenter);
	missionCopy.style.setProperty("--mission-track-x", `${shift}px`);
}

function revealCv() {
	resetCvScroll();
	if (cvReady) return;
	cvReady = true;
	mission?.classList.add("is-cv-visible");
	missionCopy?.style.removeProperty("--mission-track-x");
	cvScroll?.focus({ preventScroll: true });
}

cvScroll?.addEventListener("scroll", syncMissionScroll, { passive: true });

function typeMission() {
	if (missionStarted || !missionCopy || !missionText || !missionCursor) return;
	missionStarted = true;
	missionCopy.classList.add("is-active");

	if (reduceMotion) {
		missionCopy.style.transition = "none";
		missionText.textContent = missionSentence;
		missionCursor.classList.add("is-finished");
		revealCv();
		return;
	}

	let index = 0;
	const typeNext = () => {
		const character = missionSentence[index];
		if (character === undefined) {
			missionCursor.classList.add("is-finished");
			window.setTimeout(revealCv, reduceMotion ? 200 : 650);
			return;
		}

		missionText.textContent += character;
		trackMissionCursor();
		index += 1;
		const pause = character === " " ? 28 : 44;
		window.setTimeout(typeNext, pause);
	};

	window.setTimeout(typeNext, 260);
}


type View = "hero" | "mission";
let currentView: View = "hero";
let switching = false;
let switchTimer = 0;
let touchStartY: number | null = null;

function switchView(nextView: View): boolean {
	if (nextView === currentView || switching) return false;
	if (nextView === "mission") resetCvScroll();
	currentView = nextView;
	switching = true;
	document.body.classList.toggle("view-mission", nextView === "mission");
	mission?.classList.toggle("is-visible", nextView === "mission");
	if (nextView === "mission") typeMission();

	window.clearTimeout(switchTimer);
	switchTimer = window.setTimeout(() => {
		switching = false;
	}, reduceMotion ? 0 : 820);
	return true;
}

scrollCue?.addEventListener("click", () => switchView("mission"));
document.addEventListener(
	"wheel",
	(event) => {
		if (event.deltaY === 0 || switching) return;
		if (currentView === "mission" && cvReady && cvScroll) {
			const canScrollUp = cvScroll.scrollTop > 1;
			const canScrollDown =
				cvScroll.scrollTop + cvScroll.clientHeight < cvScroll.scrollHeight - 1;
			if ((event.deltaY < 0 && canScrollUp) || (event.deltaY > 0 && canScrollDown)) {
				return;
			}
			if (event.deltaY > 0) return;
		}
		const nextView = event.deltaY > 0 ? "mission" : "hero";
		if (nextView === currentView) return;
		event.preventDefault();
		switchView(nextView);
	},
	{ passive: false, capture: true },
);

window.addEventListener(
	"touchstart",
	(event) => {
		touchStartY = event.touches[0]?.clientY ?? null;
	},
	{ passive: true },
);

window.addEventListener(
	"touchend",
	(event) => {
		const endY = event.changedTouches[0]?.clientY;
		if (touchStartY === null || endY === undefined) return;
		const distance = touchStartY - endY;
		if (currentView === "mission" && cvReady && cvScroll) {
			if (distance > 0 || cvScroll.scrollTop > 1) {
				touchStartY = null;
				return;
			}
		}
		touchStartY = null;
		if (Math.abs(distance) < 24 || switching) return;
		switchView(distance > 0 ? "mission" : "hero");
	},
	{ passive: true },
);

window.addEventListener("keydown", (event) => {
	const movingDown = event.key === "ArrowDown" || event.key === "PageDown";
	const movingUp = event.key === "ArrowUp" || event.key === "PageUp";
	if (!movingDown && !movingUp) return;

	if (currentView === "mission" && cvReady && cvScroll) {
		const distance = event.key.startsWith("Page")
			? cvScroll.clientHeight * 0.8
			: 80;
		if (movingDown) {
			event.preventDefault();
			cvScroll.scrollBy({ top: distance, behavior: "smooth" });
			return;
		}
		if (cvScroll.scrollTop > 1) {
			event.preventDefault();
			cvScroll.scrollBy({ top: -distance, behavior: "smooth" });
			return;
		}
	}

	event.preventDefault();
	switchView(movingDown ? "mission" : "hero");
});

typeIntroduction();
if (location.hash === "#mission") switchView("mission");
sizeSolidsCanvas();
drawSolids(performance.now());
window.addEventListener("resize", () => {
	sizeSolidsCanvas();
	trackMissionCursor();
});
