#!/usr/bin/env node
/**
 * Live checks for orange-cloud + photo gate.
 * No API token required (public curls + dig).
 *
 *   npm run hosting:verify-edge
 *
 * When the photo gate is supposed to be on, a public 200 on /photos/* fails.
 * The gate is supposed to be on when HOSTING_VERIFY_EXPECT_PHOTO_403=1, the
 * live SPA bundle calls /api/gate-unlock, the unlock route hits the Worker,
 * or a sample photo already returns 403.
 */

import { execSync } from 'node:child_process';
import {
  SAMPLE_SHEET_PATH,
  SAMPLE_STILL_PATH,
  extractMainBundlePath,
  gateShouldBeEnforced,
  isWorkerUnlockResponse,
  photoStatusOk,
  spaBundleEnablesEdgeGate,
} from './verify-edge-lib.mjs';

const APEX = 'https://adubs.site';
const WWW = 'https://www.adubs.site';
const SAMPLE_PHOTO =
  process.env.HOSTING_VERIFY_PHOTO_URL?.trim() || `${APEX}${SAMPLE_STILL_PATH}`;
const SAMPLE_SHEET = `${APEX}${SAMPLE_SHEET_PATH}`;

function sh(cmd) {
  try {
    return execSync(cmd, { encoding: 'utf8' }).trim();
  } catch (e) {
    return (e.stdout || e.stderr || e.message || '').toString().trim();
  }
}

async function head(url) {
  const res = await fetch(url, { method: 'HEAD', redirect: 'manual' });
  const headers = Object.fromEntries(res.headers.entries());
  return { status: res.status, headers };
}

function flag(ok, label, detail) {
  console.log(`${ok ? 'OK ' : '!! '} ${label}${detail ? ` — ${detail}` : ''}`);
  return ok;
}

function photoDetail(photo) {
  return `status=${photo.status} cache-control=${photo.headers['cache-control'] || '?'} cf-cache-status=${photo.headers['cf-cache-status'] || 'none'}`;
}

async function probeUnlock() {
  const unlock = await fetch(`${APEX}/api/gate-unlock`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: APEX },
    body: JSON.stringify({ password: '__verify__' }),
    redirect: 'manual',
  });
  const body = (await unlock.text().catch(() => '')).slice(0, 80);
  return {
    status: unlock.status,
    workerLike: isWorkerUnlockResponse(unlock.status, body),
  };
}

async function probeSpaFlag() {
  const html = await (await fetch(APEX)).text();
  const jsPath = extractMainBundlePath(html);
  if (!jsPath) {
    return { foundBundle: false, spaHasFlag: false, jsPath: '' };
  }
  const js = await (await fetch(`${APEX}/${jsPath}`)).text();
  return {
    foundBundle: true,
    spaHasFlag: spaBundleEnablesEdgeGate(js),
    jsPath,
  };
}

async function main() {
  let failures = 0;

  const dig = sh('dig +short adubs.site A | head -4');
  const ghIps = dig.split('\n').some((ip) => ip.startsWith('185.199.'));
  const cfLikely = dig.split('\n').some((ip) => ip.startsWith('104.') || ip.startsWith('172.67.'));
  if (!flag(!ghIps || cfLikely, 'DNS A records', dig.replace(/\n/g, ', ') || '(empty)')) {
    // grey-cloud still resolves to GitHub — expected until --phase dns
    if (ghIps) {
      console.log('    (still GitHub Pages IPs → grey-cloud; AI/cache edge features inactive)');
    }
  }

  const apex = await head(`${APEX}/`);
  const apexCf = Boolean(apex.headers['cf-ray']);
  const apexServer = apex.headers.server || '';
  if (
    !flag(
      apexCf || /cloudflare/i.test(apexServer),
      'apex cf-ray / server',
      `status=${apex.status} server=${apexServer} cf-ray=${apex.headers['cf-ray'] || 'none'}`,
    )
  ) {
    failures += 1;
  }

  const www = await head(`${WWW}/`);
  const wwwLoc = www.headers.location || '';
  const wwwOk =
    (www.status === 301 || www.status === 302) && wwwLoc.startsWith('https://adubs.site');
  if (
    !flag(
      wwwOk || www.status === 200,
      'www response',
      `status=${www.status} location=${wwwLoc || '(none)'}`,
    )
  ) {
    failures += 1;
  }

  let unlock = { status: 0, workerLike: false };
  try {
    unlock = await probeUnlock();
  } catch (e) {
    unlock = { status: 0, workerLike: false, error: String(e.message || e) };
  }

  let spa = { foundBundle: false, spaHasFlag: false, jsPath: '' };
  try {
    spa = await probeSpaFlag();
  } catch (e) {
    spa = { foundBundle: false, spaHasFlag: false, jsPath: '', error: String(e.message || e) };
  }

  const photo = await head(SAMPLE_PHOTO);
  const sheet = SAMPLE_PHOTO === SAMPLE_SHEET ? photo : await head(SAMPLE_SHEET);
  const expectEnv = process.env.HOSTING_VERIFY_EXPECT_PHOTO_403 === '1' ? '1' : '';
  const enforced = gateShouldBeEnforced({
    expectEnv,
    spaHasFlag: spa.spaHasFlag,
    workerLike: unlock.workerLike,
    photoStatuses: [photo.status, sheet.status],
  });

  if (enforced) {
    console.log(
      `    (photo gate supposed to be on: expectEnv=${expectEnv || '0'} spaFlag=${spa.spaHasFlag} workerUnlock=${unlock.workerLike})`,
    );
  }

  const photos = [
    ['sample photo HEAD', photo, SAMPLE_PHOTO],
    ['sample sheet HEAD', sheet, SAMPLE_SHEET],
  ];
  for (const [label, result, url] of photos) {
    const detail = `${photoDetail(result)} url=${url}`;
    if (enforced) {
      if (!flag(photoStatusOk(result.status, true), `${label} (gate required)`, detail)) {
        failures += 1;
        console.log('    (expected 403 without cookie; a public 200 means /photos/* is world-readable)');
      }
    } else if (!flag(photoStatusOk(result.status, false), label, detail)) {
      failures += 1;
    } else if (result.status === 403) {
      console.log('    (403 expected once photo-gate Worker is live without cookie)');
    }
  }

  const robots = await fetch(`${APEX}/robots.txt`);
  const robotsText = await robots.text();
  if (!flag(robots.ok && /Content-Signal/i.test(robotsText), 'robots.txt Content-Signal')) {
    failures += 1;
  }

  if (unlock.error) {
    if (enforced) {
      failures += 1;
      flag(false, 'gate-unlock Worker route', unlock.error);
    }
  } else if (enforced) {
    if (!flag(unlock.workerLike, 'gate-unlock Worker route', `status=${unlock.status}`)) {
      failures += 1;
      console.log('    (POST /api/gate-unlock must hit the Worker, not GitHub Pages)');
    }
  } else if (unlock.workerLike) {
    flag(true, 'gate-unlock Worker route', `status=${unlock.status}`);
  } else {
    flag(true, 'gate-unlock (not required yet)', `status=${unlock.status} — routes not attached`);
    console.log('    (run npm run hosting:diagnose-edge for the zone/Worker account wait state)');
  }

  if (spa.error) {
    if (enforced) {
      failures += 1;
      flag(false, 'SPA edge flag', spa.error);
    }
  } else if (enforced) {
    if (!spa.foundBundle) {
      failures += 1;
      flag(false, 'SPA edge flag', 'could not find main JS asset');
    } else if (!flag(spa.spaHasFlag, 'SPA edge flag', spa.jsPath)) {
      failures += 1;
      console.log('    (live bundle must call /api/gate-unlock or unlocked visitors cannot load photos)');
    }
  } else if (spa.spaHasFlag) {
    flag(true, 'SPA edge flag', 'bundle references gate-unlock');
  } else {
    flag(true, 'SPA edge flag (not required yet)', 'bundle has no gate-unlock');
  }

  console.log('');
  if (failures) {
    console.log(`verify finished with ${failures} failure(s).`);
    process.exit(1);
  }
  console.log('verify finished clean.');
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
