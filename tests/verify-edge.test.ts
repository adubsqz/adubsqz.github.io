import { describe, expect, it } from 'vitest';
import {
  extractMainBundlePath,
  gateShouldBeEnforced,
  isWorkerUnlockResponse,
  photoStatusOk,
  spaBundleEnablesEdgeGate,
} from '../hosting/verify-edge-lib.mjs';

describe('photo-gate live verify helpers', () => {
  it('treats Pages 405 HTML as origin, not the Worker', () => {
    expect(isWorkerUnlockResponse(405, '<html>405 Not Allowed</html>')).toBe(false);
    expect(isWorkerUnlockResponse(404, '<html>not found</html>')).toBe(false);
  });

  it('treats Worker unlock statuses as live routes', () => {
    expect(isWorkerUnlockResponse(403, 'Forbidden')).toBe(true);
    expect(isWorkerUnlockResponse(503, 'Gate not configured')).toBe(true);
    expect(isWorkerUnlockResponse(401, 'no')).toBe(true);
    expect(isWorkerUnlockResponse(400, 'Bad request')).toBe(true);
    expect(isWorkerUnlockResponse(400, '<html>bad</html>')).toBe(false);
  });

  it('detects the baked SPA unlock path', () => {
    expect(spaBundleEnablesEdgeGate('fetch("/api/gate-unlock")')).toBe(true);
    expect(spaBundleEnablesEdgeGate('no unlock here')).toBe(false);
    expect(extractMainBundlePath('<script src="/assets/index-CgO6Ghfx.js">')).toBe(
      'assets/index-CgO6Ghfx.js',
    );
  });

  it('does not require 403 while the gate is not supposed to be on', () => {
    expect(
      gateShouldBeEnforced({
        expectEnv: '',
        spaHasFlag: false,
        workerLike: false,
        photoStatuses: [200, 200],
      }),
    ).toBe(false);
    expect(photoStatusOk(200, false)).toBe(true);
    expect(photoStatusOk(403, false)).toBe(true);
  });

  it('fails world-readable photos once the gate is supposed to be on', () => {
    expect(
      gateShouldBeEnforced({
        expectEnv: '1',
        spaHasFlag: false,
        workerLike: false,
        photoStatuses: [200],
      }),
    ).toBe(true);
    expect(
      gateShouldBeEnforced({
        expectEnv: '',
        spaHasFlag: true,
        workerLike: false,
        photoStatuses: [200],
      }),
    ).toBe(true);
    expect(
      gateShouldBeEnforced({
        expectEnv: '',
        spaHasFlag: false,
        workerLike: true,
        photoStatuses: [200],
      }),
    ).toBe(true);
    expect(
      gateShouldBeEnforced({
        expectEnv: '',
        spaHasFlag: false,
        workerLike: false,
        photoStatuses: [403, 200],
      }),
    ).toBe(true);
    expect(photoStatusOk(200, true)).toBe(false);
    expect(photoStatusOk(403, true)).toBe(true);
  });
});
