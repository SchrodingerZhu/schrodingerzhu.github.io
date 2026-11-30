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

export const folders: readonly Folder[] = [
	{
		name: "2026",
		talks: [
			{
				name: "Reussir.html",
				href: "https://reussir-lang.org/",
				about: "The Reussir programming language, reussir-lang.org",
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
