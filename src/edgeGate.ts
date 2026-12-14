/**
 * Optional Cloudflare Worker unlock for /photos/* (HttpOnly cookie).
 * Enabled only when VITE_EDGE_PHOTO_GATE===1 (production orange-cloud builds).
 * Local JWT curtain still applies; this is a no-op when the flag is off.
 */

export type EdgeUnlockPayload = {
  /** Fresh lookbook password (password form submit). */
  password?: string;
  /** Stored lookbook JWT (session restore — password not available). */
  jwt?: string;
};

export function edgePhotoGateEnabled(): boolean {
  return import.meta.env.VITE_EDGE_PHOTO_GATE === '1';
}

/**
 * POST to /api/gate-unlock so the Worker can set the signed adubs_gate cookie.
 * When `VITE_EDGE_PHOTO_GATE=1`, returns false unless unlock succeeds (2xx) so the
 * SPA does not render a lookbook whose /photos/* bytes are still 403.
 */
export async function unlockEdgePhotoGate(payload: EdgeUnlockPayload | string): Promise<boolean> {
  if (!edgePhotoGateEnabled()) return true;

  const body =
    typeof payload === 'string'
      ? { password: payload }
      : {
          ...(payload.password ? { password: payload.password } : {}),
          ...(payload.jwt ? { jwt: payload.jwt } : {}),
        };

  if (!('password' in body) && !('jwt' in body)) return false;

  try {
    const res = await fetch('/api/gate-unlock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      credentials: 'same-origin',
    });
    return res.ok;
  } catch {
    return false;
  }
}
