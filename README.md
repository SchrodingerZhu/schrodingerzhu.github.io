# schrodingerzhu.github.io

Personal website built with Astro and TypeScript.

## Production deployment

The Astro source lives on the `source` branch. Pushing that branch triggers `.github/workflows/deploy.yml`, which type-checks the project, builds the static site, and deploys `dist/` to GitHub Pages. For the first deployment, select **GitHub Actions** under the repository’s **Settings → Pages → Build and deployment → Source**.

Run the same production checks locally with `npm run build:production`, or use the fully pinned one-shot path: `nix develop -c npm run build:repro`.

## Development environment

Run `direnv allow` once to enter the Nix development shell automatically, or use `nix develop` manually. Then run `npm install` and `npm run dev` from this repository root.

Build from the pinned Nix and npm inputs in one shot with `nix develop -c npm run build:repro`.

Maple Mono is self-hosted from upstream commit `3c8c9234de17999f38ca40119b2fe3478eba108d` under the included OFL license.

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
