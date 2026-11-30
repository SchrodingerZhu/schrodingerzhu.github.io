// The talks on the /talks desktop: one folder per year, one file per deck.

export interface Talk {
	/** File name under the icon. Its extension picks the icon. */
	name: string;
	href: string;
	/** Shown in the status bar of the folder window. */
	about: string;
}

export interface Folder {
	name: string;
	talks: readonly Talk[];
}

const LLVM = "LLVM Developers' Meeting 2026";

const SEMINAR = "System Seminar";

export const folders: readonly Folder[] = [
	{
		name: "2022",
		talks: [
			{
				name: "Let's Construct Paths.pdf",
				href: "/presentation/mltt-in-agda.pdf",
				about: `${SEMINAR}: introduction to MLTT in Agda`,
			},
			{
				name: "Let's Fill the Gap.pdf",
				href: "/presentation/fill-the-gap.pdf",
				about: "Proposal presentation: functional programming backend development",
			},
		],
	},
	{
		name: "2023",
		talks: [
			{
				name: "Regular Expression Derivatives.pdf",
				href: "/presentation/regular-expression-derivatives.pdf",
				about: `${SEMINAR}: an algebraic approach to generate DFAs`,
			},
		],
	},
	{
		name: "2024",
		talks: [
			{
				name: "Rethinking Reuse Analysis.pdf",
				href: "/presentation/rethinking-reuse.pdf",
				about: "January 5, 2024",
			},
			{
				name: "Paguroidea.pdf",
				href: "/presentation/paguroidea-cc24.pdf",
				about: "CC'24: Fused Parser Generator with Transparent Semantic Actions",
			},
		],
	},
	{
		name: "2025",
		talks: [
			{
				name: "Invariant Lifetime and Permission Separation.pdf",
				href: "/presentation/invariant-lifetime.pdf",
				about: `${SEMINAR}, May 9, 2025`,
			},
			{
				name: "Fall Six-Month Review.pdf",
				href: "/presentation/six-month-reviews-fall-2025.pdf",
				about: "Six-month review, fall 2025",
			},
		],
	},
	{
		name: "2026",
		talks: [
			{
				name: "Reussir.html",
				href: "https://reussir-lang.org/",
				about: "The Reussir programming language, reussir-lang.org",
			},
			{
				name: "Sawtooth Reordering.pdf",
				href: "/presentation/sawtooth-reordering.pdf",
				about: "Improving CuTile FlashAttention on NVIDIA GB10",
			},
			{
				name: "Spring Six-Month Review.pdf",
				href: "/presentation/six-month-reviews-spring-2026.pdf",
				about: "Six-month review, spring 2026",
			},
			{
				name: "Bridging Performance and Reliability.pdf",
				href: "/presentation/llvm-dev-2026-baremetal-heap-allocator.pdf",
				about: `${LLVM}, technical talk`,
			},
			{
				name: "Status of malloc in LLVM-libc.pdf",
				href: "/presentation/llvm-dev-2026-status-of-malloc.pdf",
				about: `${LLVM}, workshop talk`,
			},
			{
				name: "Baremetal Address Sanitizer.pdf",
				href: "/presentation/llvm-dev-2026-baremetal-asan.pdf",
				about: `${LLVM}, workshop talk`,
			},
			{
				name: "Thesis Six-Month Review.pdf",
				href: "/presentation/six-month-reviews-fall-2026.pdf",
				about: "Six-month review, fall 2026",
			},
			{
				name: "Thesis Six-Month Review.html",
				href: "/presentation/six-month-reviews-fall-2026.html",
				about: "Six-month review, fall 2026, animated",
			},
		],
	},
];
