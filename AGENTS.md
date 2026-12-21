## Learned User Preferences

- Prefers clear runtime-path explanations when behavior is unexpected, especially whether execution is in local scripts versus Cursor tooling.
- Uses `.env.local` for local script configuration and expects environment updates to apply cleanly to CLI workflows.
- Expects gallery-related NPM scripts to stay thin wrappers over bash and Python helpers.
- Before committing gallery photo imports (new binaries under `public/photos/still-life/` or `src/gallery-manifest.json` changes from `gallery:import`): ask for explicit confirmation; do not commit imported photos without approval.
- For gallery `photo-prompt` / curation, words like "slightly" or similar minimal qualifiers mean very conservative corrections (user flagged `dusk1` when a subtle lift-shadows / warmth intent still came out overcooked under `photo_prompt`). Prefer narrower prompts, lower recipe strength when applicable, or dry-run / visual review before import. Some frames (neon/signage like `03410006`) need less haze and more clarity/vividness/brilliance — metric auto-recipes may be too conservative or push the wrong direction there.
- Expired-film color naturalization uses the local `photo-prompt` CLI in `~/photography/photo-prompt`, not Hugging Face vision/LLM training for color work; GIMP edits may complement `photo-prompt` for expired-film touch-ups.
- For cooling or neutralizing warm/sepia casts, don't rely on natural-language "cool" alone — `photo-prompt` rule-fallback and Ollama often apply positive `temperature` (warmer); use manual recipes with negative `temperature` when needed.
- For gallery curation maps: prefer one staging file — `.tmp/staged-curation.json` only; avoid ad-hoc map names (e.g. `curation-three.json`, `remap-dusk1.json`) and avoid extra map files unless necessary.
- Prefers business-oriented examples that connect technical capabilities to photography outcomes such as gallery updates, inquiry-to-invoice flow, password-gated launches, and public buying experience.
- **Gallery sources:** Paths under `~/photography/originals/` are **masters** — never edit or overwrite in place. Always publish via copy + resize + © burn-in (`burn_resize_watermark` / `gallery:import`) into `public/photos/still-life/`. **photo-prompt `exports/`** files are already tone/processed by photo-prompt but still need the **gallery web pass** (`burn_resize_watermark`) for max dimensions and the **bottom-right © burn-in**; the **diagonal** “watermark” in the UI is **CSS-only** (`WatermarkedImage`) and is **not** part of the JPEG from Python.
- **Work / maker's space:** Seven Card Horseshoe on grain paper (`#f4efe6`); contact-sheet lookbook is retired on Work. Horseshoe seats keep natural aspect — no `object-fit: cover` or forced 3:4 crop. Prefer dual clear-bg logos and an About on grain with XL logo (no proof-plate weird borders); Portfolio nav should be the full sheet of all publishes. Land these UI changes on `develop` before merging to `main`.

## Learned Workspace Facts

- Gallery Python tooling lives under `tools/gallery/`; import as `gallery` with `PYTHONPATH=tools` (repo ignores `scripts/**`, so committed automation avoids `scripts/`). `.venv-gallery/`, `__pycache__/`, and `.pytest_cache/` are gitignored.
- Gallery NPM scripts: `gallery:test` (pytest via `tools/run_gallery_pytest.sh` and `.venv-gallery`), `gallery:import` (optional `--stage-only` HITL → `.tmp/gallery-hitl`), `gallery:promote` (`--list` / `--tokens` / `--approve-all`), `gallery:verify` (manifest parity, publish max dimensions from `GALLERY_MAX_*`, heuristic check for © burn-in in the label region; `npm run gallery:verify -- --parity-only` or `GALLERY_VERIFY_SKIP_WATERMARK=1` when needed), `gallery:sheet-thumbs` (rebuild `public/photos/sheet/` from still-life publishes; always writes `.jpg`), `gallery:doctor`, `gallery:draft-probe-map` (random `~/originals` files not in manifest → probe JSON).
- Gallery manifest records finished work only (model B; no in-progress rows). Humans declare `bw` / `color` / `redscale` / `people` / `about` import buckets (legacy `still-life` maps to `about`), symlink vs copy, and optional `photo-prompt` text.
- Expired-film batch: per-frame color-analysis recipes via `~/photography/photo-prompt/scripts/batch_expired_film_recipes.py` → `{stem}_expired-film-naturalize.json`; apply with `photo-prompt apply` into `~/photography/photo-prompt/exports/` (masters in `~/photography/originals/` stay untouched).
- Import pipeline: always-on screening (`tools/gallery/screen_asset.py`), then optional `photo-prompt` (map `photo_prompt` or auto-generated from screening), then Pillow resize + burn-in watermark (`tools/gallery/optimize_publish.py`), then copy/symlink into `public/photos/still-life/`. Rejects and dry-run failures exit non-zero; see README Photo curation for env tunables.
- Optional gallery env: `GALLERY_REPO_ROOT`, `GALLERY_PHOTO_PROMPT`, `GALLERY_PHOTO_PROMPT_TIMEOUT`, `GALLERY_PHOTO_PROMPT_MODEL`, screening tunables (`GALLERY_SCREEN_*`, see README), resize/watermark tunables (`README` Photo curation), `GALLERY_SKIP_WATERMARK=1` (one-shot re-encode of already-watermarked sources), `GALLERY_IMPORT_SKIP_AUTO_PROMPT=1` (disable metric auto-prompt for the run). Gallery Python reads `.env` / `.env.local` from the repo root (and from `GALLERY_REPO_ROOT` when set) via `python-dotenv`, without overwriting already-exported shell variables.
- `photo-prompt` CLI lives in a sibling repo at `~/photography/photo-prompt` (its own git repo, `github.com/adubsqz/photo-prompt`). It is **not** vendored or submoduled into adubsqz. `tools/gallery/photo_prompt.py` discovers it in this order: (1) `GALLERY_PHOTO_PROMPT` env var, (2) `~/photography/photo-prompt/.venv/bin/photo-prompt`, (3) legacy `~/photo-prompt/.venv/bin/photo-prompt`, (4) bare `photo-prompt` on `PATH`. `.env.local` pins the explicit absolute path. If the venv shebangs ever break (e.g. after moving the repo), repair with `~/photography/photo-prompt/.venv/bin/python -m pip install --force-reinstall --no-deps -e ~/photography/photo-prompt`.
- Work maker's space uses the Seven Card Horseshoe; Vite `manifest-asset-guard` 404s any still-life path not listed in `gallery-manifest.json` (Shooks Run seats need a `shooks_run` or full-path manifest entry). Guard 404 responses must not use week-long `Cache-Control`. Horseshoe grid images use `sheetUrl()` (`/photos/sheet/`); lightbox uses still-life. Portfolio `resolveSheetImagePath` rewrites image extensions to `.jpg`; `sheetUrl` currently keeps the manifest extension, so `.JPG` rows 404 on Pages.
- Lookbook unlock: client JWT in `src/galleryJwt.ts`. When `VITE_EDGE_PHOTO_GATE=1`, `unlockEdgePhotoGate` POSTs `/api/gate-unlock` and ignores the result. A live photo-gate Worker with a failed cookie mint still opens the lookbook, then `/photos/*` returns 403. Runbook: `hosting/AUTOMATION.md`. Daily check: `.github/workflows/edge-monitor.yml`.
- Dual clear-bg logos live at `public/adubsqz_logo_{black,white}.png` (BrandMark ground). Photo fidelity / double-watermark coverage: CSS overlay `WatermarkedImage` + JPEG © burn-in via `burn_resize_watermark`; tests in `makers-space-fidelity`, `gallery_tests/test_makers_space_burn_in.py`, and `e2e/makers-space.spec.ts`.
- Root package `build` runs `vite build` only. E2E entry is `playwright-cli.mjs` (pins `PLAYWRIGHT_BROWSERS_PATH` to `.pw-browsers/`); agents: `node playwright-cli.mjs --wrapper-help` for copy-paste examples; all other args pass through to Playwright.
- Cloud-agent onboarding: `skills/cloud-agent-starter/SKILL.md`. Live shop is GitHub Pages (not Vercel). Run: `npm ci`; `npm run dev` (Vite); `VITE_E2E=1` for Playwright gate bypass; `npm run test:run`; `npm run gallery:test`; `npm run playwright:install && npm run test:e2e`; CI does not run Playwright.
- Inquiry on Pages uses Web3Forms / mailto via `src/inquireStatic.ts`. Remote delivery requires JSON `success: true`. Mailto fallback still shows the modal success copy. `api/` is unused at runtime. Do not add the Vercel CLI to app dependencies.

## Cursor Cloud specific instructions

### Services overview

| Service | Start command | Notes |
| --- | --- | --- |
| Vite dev server (frontend) | `npm run dev` | SPA on port 5173; this is the Pages-shaped shop (gate + Request Invoice) |
| Gallery Python tests | `npm run gallery:test` | Auto-creates `.venv-gallery/` if missing |

### Running the app

- `npm run dev` serves the React SPA, client JWT password gate, and Web3Forms / mailto inquiry forms. You do not need `vercel dev` for the live shop path.
- Set `VITE_E2E=1` to bypass the password gate. There is no `GALLERY_PASSWORD` cookie on Pages.
- No database or external service is required to start the frontend.

### Lint / Test / Build

- **Lint:** `npm run lint` (runs `tsc --noEmit` against both `tsconfig.json` and `tsconfig.api.json`)
- **Unit tests:** `npm run test:run` (Vitest; inquiry tests mock Web3Forms / mailto)
- **Gallery tests:** `npm run gallery:test` (pytest)
- **E2E:** `npm run playwright:install` (one-time), then `npm run test:e2e` (starts its own Vite server with `VITE_E2E=1`)
- **Build:** `npm run build` (Vite production build → `dist/`)

### Gotchas

- The VM needs `python3.12-venv` apt package for gallery venv creation (`apt-get install -y python3.12-venv` if missing).
- Playwright browsers install into `.pw-browsers/` (repo-local, not system-wide). Run `npm run playwright:install` after a fresh `npm install` if the browser cache is empty.
- E2E tests reuse an existing dev server on port 5173 outside CI. Stop any pre-existing server or set `VITE_E2E=1` on it to avoid hitting the password gate.
