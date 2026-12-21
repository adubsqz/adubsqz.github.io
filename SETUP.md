# Setup Guide: Inquiry-to-invoice on GitHub Pages

Live shop: [adubs.site](https://adubs.site). Production is **GitHub Pages + Cloudflare DNS**. Do not treat Vercel, Resend, or `adubs.shop` as the live path.

## What actually runs

1. Visitor unlocks the lookbook with the client JWT gate (`src/galleryJwt.ts`).
2. Lightbox **Request Invoice** or About **let's talk** opens a form.
3. The browser submits via Web3Forms when `VITE_WEB3FORMS_ACCESS_KEY` is set and `POST` to `https://api.web3forms.com/submit` returns JSON `success: true`. Otherwise `src/inquireStatic.ts` navigates to `mailto:adubsqz@gmail.com`. The studio gets that message only if the visitor sends the draft.
4. You quote off-site (Zelle / Venmo / PayPal Invoice). There is no Stripe checkout.

`api/inquire.ts` and `api/auth.ts` are unused on Pages. `npm run dev` is the right local command.

## Web3Forms (recommended)

FormSubmit is **not** used (it injects sponsor ads into notification emails). Use Web3Forms instead — free tier, no ads.

1. Create a free access key at [https://web3forms.com](https://web3forms.com) for **adubsqz@gmail.com**.
2. Add GitHub Actions secret `VITE_WEB3FORMS_ACCESS_KEY` (baked into Pages builds via `.github/workflows/pages.yml`).
3. For local testing, put the same key in `.env.local` as `VITE_WEB3FORMS_ACCESS_KEY=…`.

Without the key, every inquiry opens the visitor's mail app with a draft to `adubsqz@gmail.com`.

## Environment variables

Create `.env.local` in the repo root when you need overrides. None of these are required to view the Vite UI.

| Variable | Required for Pages shop | Purpose |
| --- | --- | --- |
| `VITE_WEB3FORMS_ACCESS_KEY` | Recommended | Public Web3Forms access key (safe for the browser). Actions secret of the same name for Pages builds |
| `VITE_E2E` | Tests only | Set to `1` to skip the password gate in Playwright |
| `VITE_CF_BEACON_TOKEN` | No | Cloudflare Web Analytics beacon; GitHub Actions secret of the same name for Pages builds |
| `VITE_EDGE_PHOTO_GATE` | No | Set to `1` (Actions secret) so the Pages build POSTs `/api/gate-unlock` after the lookbook JWT. The lookbook still opens when that POST fails. See [hosting/AUTOMATION.md](./hosting/AUTOMATION.md) |
| `GALLERY_PHOTO_PROMPT` | Gallery CLI only | Absolute path to the `photo-prompt` binary |
| `GALLERY_ORIGINALS` | Backfill only | Override `~/photography/originals` when recording scan pixels |

Photo-gate **Worker** deploys from [`.github/workflows/photo-gate.yml`](./.github/workflows/photo-gate.yml) on relevant `main` pushes. That job needs Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (optional `CLOUDFLARE_ZONE_ID`). Details: [hosting/AUTOMATION.md](./hosting/AUTOMATION.md).

Do not put Resend or Vercel keys in `.env` / `.env.example`. Rotate anything that was ever committed.

## Testing the inquiry flow

GitHub Actions does not send real mail. Unit tests mock Web3Forms / mailto.

1. `npm run dev` (with `VITE_WEB3FORMS_ACCESS_KEY` in `.env.local` to exercise remote submit)
2. Unlock the gate (or `VITE_E2E=1`)
3. Open a still → **Request Invoice**, or About → **let's talk**
4. Submit; confirm the network call goes to Web3Forms (or mailto fallback)

## Your workflow after an inquiry

1. Read the Web3Forms (or mailto) message in `adubsqz@gmail.com`
2. Quote from original-scan pixels in `src/gallery-manifest.json` (`master_width` / `master_height`), not the 2400px web JPEG
3. Send a Zelle / Venmo / PayPal invoice off-site

## DNS / www TLS

1. Cloudflare DNS for `adubs.site` — apex A records to GitHub Pages IPs and `www` CNAME to `adubsqz.github.io`, both **proxied (orange cloud)**
2. Cloudflare SSL/TLS pinned to **Full** (Automatic SSL/TLS off). The GitHub origin certificate lapsed 2026-12-09 and cannot renew while proxied; Full (strict) would 526, Flexible would loop
3. GitHub Pages custom domain `adubs.site`; GitHub serves the `www` → apex 301 through the proxy
4. `npm run hosting:verify-edge` checks the live edge; the **Edge monitor** Action runs it daily

If `www.adubs.site` shows a TLS error, the `www` record has fallen back to DNS-only. See [hosting/AUTOMATION.md](./hosting/AUTOMATION.md).

## Troubleshooting

**Form said it sent, but the studio inbox is empty?**

- Web3Forms counts as delivered only when `POST` to `https://api.web3forms.com/submit` returns JSON `success: true` (`remoteSucceeded` in `src/inquireStatic.ts`). A missing `VITE_WEB3FORMS_ACCESS_KEY`, a blocked request, or any other body falls through to `mailto:adubsqz@gmail.com` via `window.location.href`.
- `submitPrintInquiry` and `submitContactMessage` both return `void` after that handoff. **Request Invoice** then shows "Quote request sent" and promises an email reply. **Contact** shows "Message sent" and `sentConfirmationHint`, which tells the visitor to check *their* inbox.
- The studio receives the message only after the visitor sends the draft. Dismissing the composer or closing the sheet ends the attempt.
- Confirm the Actions secret and that a Pages build ran after it was set. In DevTools, a remote send is the Web3Forms call; a mailto attempt navigates to `mailto:`.

**Lookbook opens and every photo is 403?**

- The Pages build has `VITE_EDGE_PHOTO_GATE=1`, and the photo-gate Worker is rejecting `/photos/*` because the `adubs_gate` cookie was not set.
- `unlockEdgePhotoGate` ignores the unlock status, so a correct password still opens the lookbook. In DevTools, `POST /api/gate-unlock` should be **200** with `Set-Cookie`. **400**, **403**, **405**, or **503** means no cookie. See [hosting/AUTOMATION.md](./hosting/AUTOMATION.md).

**Horseshoe grid thumbs 404, lightbox still opens?**

- Work seats load `sheetUrl()` under `/photos/sheet/`. Committed thumbs are lowercase `.jpg`. Manifest rows that still end in `.JPG` request `/photos/sheet/bw/30570008-kiln.JPG` (and the other eight `.JPG` paths). GitHub Pages is case-sensitive, so those grid images 404 while the lightbox still-life URL works.
- Portfolio already rewrites the extension in `resolveSheetImagePath`. `npm run gallery:sheet-thumbs` writes every sheet file as `.jpg`; horseshoe requests still follow the manifest extension.

**Password gate in e2e?**

- Playwright must run with `VITE_E2E=1`. Stop a leftover `npm run dev` on port 5173 or start it with that env.

**Print sizes look too small?**

- The site never serves files from `originals/`. Run `npm run gallery:backfill-master-size -- --write` on a machine that has `~/photography/originals` so the manifest stores scan resolution.
