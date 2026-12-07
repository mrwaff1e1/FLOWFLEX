# Flow Flex — 3D AI Model Index

A 3D dark-void monochrome web application for exploring, searching, targeting, and comparing **1,919 AI models** across **310 providers** using the bundled dataset (`src/data/models.json`).

## Features

- **3D Floating Particle Void**: Full-screen Three.js WebGL black void with animated drifting particles, subtle spatial wireframe geometry, and mouse parallax.
- **Top Navigation**: Streamlined navigation across **Home page**, **Model search**, **Targeted models**, and **Account**.
- **Home page**: 3D overview hero, live dataset stats strip, and 6 Top 10 leaderboards with instant model detail inspection and target bookmarking.
- **Model search**: Instant live search (`/` to focus, `Esc` to clear), combinable filters (provider, release year, input pricing, context window, benchmark availability), sortable 12-column table, responsive mobile cards, and 50/page pagination.
- **Targeted models & Compare**: Star models to curate a shortlist, inspect full benchmark ranks, and compare up to 3 models side by side.
- **Account & Cloud Sync**: Google Sign-In via Firebase Auth persists your targeted models to Cloud Firestore under hardened owner-only security rules (`firestore.rules`).

## Running Locally & Building

```bash
# Start the development server on port 3000
npm run dev

# Run unit tests
npx --yes tsx --test src/utils/modelStats.test.ts

# Type-check and build the production bundle into dist/
npm run lint
npm run build
```

## Updating the Dataset (`models.json`)

The conversion script `scripts/convert-dataset.mjs` parses the exported `Sheet1` HTML table (`public/assets/aistudio/Sheet1_5c2053b2.html`) into `src/data/models.json` while validating all 13 expected columns, decoding HTML entities, and keeping `n/a` values as `null` (never guessed or coerced to `0`).

```bash
npm run build:data
```
