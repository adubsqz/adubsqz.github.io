# adubsqz — photography

Public site: [adubs.site](https://adubs.site) (A-D-U-B-S dot site), GitHub Pages.

This README describes the shop as it exists on **`develop`**. GitHub Pages builds **`main`**. Work UI and site docs land on `develop` first.

## How the site looks

Ink `#1a1714` for the password curtain. Grain paper `#f4efe6` for Work, Portfolio chrome, and About. Body type is Nunito; captions are IBM Plex Mono. The mark is the clear-ground logo pair `public/adubsqz_logo_{black,white}.png` — white on ink, black on grain.

The SPA has three nav views after unlock: **Work**, **Portfolio**, **About**. Clicking the mark returns to Work. There is no Contact tab; About **let's talk** opens the contact sheet.

### Password gate

Visitors land on an ink curtain with a still collage and the white logo. Copy on the gate: **35mm and medium-format stills. Password opens the lookbook.** They type the lookbook password and receive a 30-day JWT in `localStorage` (`src/galleryJwt.ts`). The UI never prints the password. **Need the lookbook password? DM @adubsqz.** A second link, **wanna make stuff together?**, goes to the open-bench page. Share the password in Stories, DMs, or cards.

`VITE_E2E=1` skips the gate for Playwright.

### Work

Work is the maker's space: seven frames in a Seven Card Horseshoe on grain. Seats keep native aspect (`object-fit: contain`). Desktop layout:

```text
    3     5
  2    4    6
    1     7
```

Phone rows: `3|5`, then `2|4|6`, then `1|7`. The horseshoe rotates daily on the America/Denver calendar from epoch `2026-11-05`. Day 1 includes two Shooks Run seats. Opening a plate is a look-only lightbox (Close). Print quotes live on Portfolio.

### Portfolio

Portfolio is the full contact sheet of published `bw`, `color`, `redscale`, and `people` frames. Order is stable (`arrangeContactSheet`). Grid cells use `/photos/sheet/` thumbs when present; the lightbox uses the full `/photos/still-life/` JPEG. From a plate: **Request a print quote** or **Licensing or hire**. There is no public checkout. Quote sizes run from a locket up through house-scale prints when the manifest has original scan pixels.

### About

About sits on grain with the XL black logo, an NYC proof still, film-first voice, and a short software / portfolio-site pitch. **let's talk** opens contact. Rights copy lives in that UI.

Ungated geo pages (outside the password curtain): [`/colorado-springs.html`](https://adubs.site/colorado-springs.html), [`/nyc.html`](https://adubs.site/nyc.html).

Published JPEGs carry a burned-in `© adubsqz`. The diagonal `adubsqz` overlay in the UI is CSS only (`WatermarkedImage`).

## License and use restrictions

Copyright © 2026 Alexander Ames. All rights reserved.

This repository, the adubsqz photography portfolio, all photographs, image files, source code, visual design, written
content, metadata, and build outputs are proprietary. No copying, redistribution, modification, publication, scraping,
dataset inclusion, model training, AI/ML ingestion, embedding generation, indexing, benchmarking, or derivative use is
permitted without prior written permission.

Any print sale, image license, film/TV clearance, syndication, rental, or commercial use must be confirmed in a separate
written agreement. See [LICENSE](./LICENSE) for the full terms.

These terms are asserted to crawlers by `public/robots.txt` (Content Signals) and
`public/.well-known/tdmrep.json` (EU Article 4 opt-out). Those are stated preferences, not
enforcement — see [docs/ai-crawler-controls.md](./docs/ai-crawler-controls.md) for what
actually blocks non-compliant AI crawlers and why it is not active yet.

## Runtime

**Production is GitHub Pages + Cloudflare DNS at [adubs.site](https://adubs.site).** The published shop is a static SPA. `api/` may remain in the repo for unused experiments; Pages does not call `/api/auth` or `/api/inquire`.

Inquiries go from the browser (`src/inquireStatic.ts`): Web3Forms when `VITE_WEB3FORMS_ACCESS_KEY` is set, otherwise FormSubmit, then `mailto:adubsqz@gmail.com` if the remote POST fails. See [SETUP.md](./SETUP.md).

When `VITE_EDGE_PHOTO_GATE=1`, unlock also POSTs `/api/gate-unlock` for the photo-gate Worker cookie. Details: [hosting/AUTOMATION.md](./hosting/AUTOMATION.md).

### www TLS

GitHub Pages custom domain must list **both** `adubs.site` and `www.adubs.site`. Apex A/AAAA → GitHub Pages IPs; `www` CNAME → `adubsqz.github.io`. On this branch, SETUP keeps those Cloudflare records DNS-only (grey cloud) until you intentionally proxy. Enforce HTTPS in Pages after GitHub issues the cert.

### Analytics

Cloudflare Web Analytics. Put the beacon token in GitHub Actions secret `VITE_CF_BEACON_TOKEN` (baked in at `npm run build` via `.github/workflows/pages.yml`). Locally, set it in `.env.local`. Empty token means no beacon. The beacon mounts in `main.tsx` before unlock.

## Development

```bash
npm install
npm run dev           # shop UI at http://localhost:5173
```

That is the production-shaped stack: Vite SPA, client JWT gate, inquiry forms. `npm run lint` typechecks the app.

Vite `manifest-asset-guard` 404s any still-life or sheet path that is not in `src/gallery-manifest.json`. Guard 404s use `Cache-Control: no-store`.

## Tests

- **Unit / component (Vitest):** `npm run test` or `npm run test:run`
- **E2E (Playwright):** `npm run playwright:install` once per machine, then `npm run test:e2e`

Playwright starts Vite with `VITE_E2E=1`. If it reuses a leftover `npm run dev` without that env, you will still see the password screen. Stop that server, or run `VITE_E2E=1 npm run dev`.

CI (`.github/workflows/ci.yml`) runs on `main` pushes and on pull requests into `main`.

## Build

```bash
npm run build
npm run preview
```

Pages deploy: `.github/workflows/pages.yml` on `main`.

## Photo curation workflow

**Real imports need the machine that can see `~/photography/originals/` and local photo-prompt. Cloud VMs should not invent those paths.**

Python tooling lives under **`tools/gallery/`**. Design and contracts: **`docs/superpowers/specs/2026-04-30-gallery-pipeline-design.md`**.

Masters under `~/photography/originals/` stay untouched. Publish is copy + screen + optional grade + resize + burn-in into `public/photos/still-life/`. `photo-prompt` `exports/` still need that web pass. Ask before committing photo binaries or manifest rows from `gallery:import`.

Requirements:

- **`python3`** on PATH (npm scripts create **`./.venv-gallery`** via the shell wrappers).
- **`bash`** (for **`tools/run_gallery_*.sh`**).

**Environment:** Gallery commands load **`.env`** then **`.env.local`** from the repo root (and from **`GALLERY_REPO_ROOT`**, when set), without overriding variables already exported in your shell. Pin **`GALLERY_PHOTO_PROMPT`** in **`.env.local`** on the machine that actually has photo-prompt.

`photo-prompt` is a sibling CLI, not vendored here. Discovery order in `tools/gallery/photo_prompt.py`: `GALLERY_PHOTO_PROMPT`, then `~/photography/photo-prompt/.venv/bin/photo-prompt`, then legacy `~/photo-prompt/.venv/bin/photo-prompt`, then bare `photo-prompt` on `PATH`.

**Real imports need the machine that can see `~/photography/originals/` and local photo-prompt. Cloud VMs should not invent those paths.**

Commands (run imports, probe maps, and original-size backfill only on that machine):

```bash
npm run gallery:doctor                           # resolves repo paths + photo-prompt binary hint
npm run gallery:test                             # pytest (gallery tooling)
npm run gallery:verify                           # parity + max dimensions + burn-in watermark heuristic (`--parity-only` / `GALLERY_VERIFY_SKIP_WATERMARK=1` to narrow)
npm run gallery:sheet-thumbs                     # rebuild contact-sheet thumbs under public/photos/sheet/ (max edge 640)
npm run gallery:import -- --map YOUR_MAP.json   # optional: --dry-run, --limit N, --stage-only (HITL)
npm run gallery:promote -- --list             # human review queue → then --tokens … or --approve-all
npm run gallery:draft-probe-map -- -o .tmp/staged-curation.json   # random originals not in manifest (script default ~/originals)
npm run gallery:backfill-master-size                             # dry-run original-scan pixels into the manifest
npm run gallery:backfill-master-size -- --write                  # write master_width/master_height only (never originals)
```

`gallery:backfill-master-size` looks at `$GALLERY_ORIGINALS`, then `~/photography/originals`, then `~/originals`. Prefer `.tmp/staged-curation.json` as the one staging map.

**Human-in-the-loop (`--stage-only`):** By default, **`gallery:import`** writes into **`public/`** and **`src/gallery-manifest.json`**. With **`--stage-only`**, nothing touches **`public/`** or the main manifest. Optimized files go to **`.tmp/gallery-hitl/photos/still-life/…`**, and **`.tmp/gallery-hitl/pending.json`** records the queue. Review those files locally, then promote:

```bash
npm run gallery:import -- --map YOUR_MAP.json --stage-only
npm run gallery:promote -- --list
npm run gallery:promote -- --dry-run --tokens color/one.jpg color/two.jpg
npm run gallery:promote -- --tokens color/one.jpg color/two.jpg
npm run gallery:promote -- --drop-tokens color/reject.jpg
```

Use **`--approve-all`** only after you trust the whole queue. **`--replace`** overwrites an existing file under **`public/photos/still-life/`**. **`.tmp/review/`** holds short-lived copies **before** **`photo-prompt`**; the HITL tree is the **post-process** output.

**Probe screening:** `draft-probe-map` skips filenames already in the manifest and assigns **`probe-NN-…`** dest names:

```bash
npm run gallery:draft-probe-map -- -o .tmp/staged-curation.json --count 8 --bucket color --seed 42
npm run gallery:import -- --map .tmp/staged-curation.json --dry-run
```

**Real imports need the machine that can see `~/photography/originals/` and local photo-prompt. Cloud VMs should not invent those paths.** Add **`--recursive`** if scans live in subfolders. Hand-written **`photo_prompt`** in the map is passed verbatim. Remove **`--dry-run`** only on the machine that has the masters, after you approve the publish.

Maps use **`{ "entries": [ { "source", "bucket", "link_mode", "dest_basename"?, "photo_prompt"? }, … ] }`**. Sample: **`tools/gallery/examples/curation-map.sample.json`**.

- **`bucket`:** **`bw`** | **`color`** | **`redscale`** | **`people`** | **`about`** (legacy **`still-life`** maps to **`about`**). Published **`bw` / `color` / `redscale` / `people`** frames are the Portfolio sheet. **`about`** uses bare filenames under **`public/photos/still-life/`** and stays off that sheet. **`shooks_run`** rows live in the manifest for Work seats and the Vite allowlist.
- **`link_mode`:** **`copy`** | **`symlink`**. If **`symlink`** would point through **`.tmp`**, the importer writes a **`copy`** into **`public/`**.
- **`photo_prompt`:** optional. Invokes local **`photo-prompt`** after screening. When omitted, the importer may still run **`photo-prompt`** with an auto prompt from screening metrics. Map text wins.
- **`screening` (always on):** minimum edge, Laplacian sharpness, and conservative develop hints on the **source file**. Failures exit **non-zero**. **`--dry-run`** exits **1** if any row would fail.

  Optional tuning: **`GALLERY_SCREEN_MIN_EDGE`** (default **400**), **`GALLERY_SCREEN_BLUR_MIN_VAR`** (default **20**), **`GALLERY_SCREEN_LAP_MAX_EDGE`** (default **1024**), **`GALLERY_SCREEN_SHADOW_FRAC`**, **`GALLERY_SCREEN_HIGHLIGHT_FRAC`**, **`GALLERY_SCREEN_LUMA_STD_MIN`**, **`GALLERY_SCREEN_SAT_MEAN_MIN`**, **`GALLERY_SCREEN_CAST_RB`**, **`GALLERY_SCREEN_PROMPT_MAX_PARTS`** (default **8** — caps auto-generated hint fragments only).

**Publish step:** screening, optional **`photo-prompt`**, downscale (default max **2400×2400**, aspect preserved), burned-in **`© adubsqz`** (default JPEG quality **92**). Overrides: **`GALLERY_MAX_WIDTH`**, **`GALLERY_MAX_HEIGHT`**, **`GALLERY_JPEG_QUALITY`**, **`GALLERY_WATERMARK_TEXT`**, **`GALLERY_WATERMARK_OPACITY`**, **`GALLERY_WATERMARK_POSITION`**, **`GALLERY_STRIP_EXIF=1`**, **`GALLERY_SKIP_WATERMARK=1`** (re-encode already watermarked intermediates only), **`GALLERY_IMPORT_SKIP_AUTO_PROMPT=1`**. Requires **Pillow** and **NumPy**.

**Direct import:** successful rows append to **`src/gallery-manifest.json`** and land under **`public/photos/still-life/`**. **`--stage-only`** waits for **`gallery:promote`**.

**Real imports need the machine that can see `~/photography/originals/` and local photo-prompt. Cloud VMs should not invent those paths.**

## More

See [SETUP.md](./SETUP.md) for the Pages inquiry path and DNS / www TLS.

See [docs/ai-crawler-controls.md](./docs/ai-crawler-controls.md) for the AI crawler posture
and the Cloudflare runbook.

Edge automation: [hosting/AUTOMATION.md](./hosting/AUTOMATION.md).

Horseshoe design: [docs/superpowers/specs/2026-11-04-makers-space-horseshoe-design.md](./docs/superpowers/specs/2026-11-04-makers-space-horseshoe-design.md).
