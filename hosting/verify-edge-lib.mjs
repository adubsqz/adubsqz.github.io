/**
 * Shared live-edge checks for photo-gate strictness.
 * Used by hosting/verify-edge.mjs and unit tests.
 */

export const SAMPLE_STILL_PATH = '/photos/still-life/color/cheers.jpg';
export const SAMPLE_SHEET_PATH = '/photos/sheet/color/cheers.jpg';

export function isWorkerUnlockResponse(status, body) {
  const text = String(body || '');
  return (
    status === 401 ||
    status === 403 ||
    status === 503 ||
    (status === 400 && !/html/i.test(text))
  );
}

export function spaBundleEnablesEdgeGate(jsText) {
  return String(jsText || '').includes('/api/gate-unlock');
}

/**
 * The gate is "supposed to be on" when any of these are true:
 * - CI/ops set HOSTING_VERIFY_EXPECT_PHOTO_403=1
 * - the live SPA was built with VITE_EDGE_PHOTO_GATE=1
 * - POST /api/gate-unlock already hits the Worker
 * - a sample photo already returns 403 without a cookie
 */
export function gateShouldBeEnforced({
  expectEnv,
  spaHasFlag,
  workerLike,
  photoStatuses = [],
} = {}) {
  if (expectEnv === '1') return true;
  if (spaHasFlag) return true;
  if (workerLike) return true;
  return photoStatuses.some((status) => status === 403);
}

export function photoStatusOk(status, enforced) {
  if (enforced) return status === 403;
  return status === 200 || status === 403;
}

export function extractMainBundlePath(html) {
  const match = String(html || '').match(/assets\/index-[^"' ]+\.js/);
  return match ? match[0] : '';
}
