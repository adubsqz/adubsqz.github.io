/**
 * Hang list for physical framed pieces on Work.
 * Add a row only after Alexander approves a PNG or WebP cutout with a
 * transparent surround. Room JPEGs, glare shots, and Portfolio stills stay off.
 */

export type FramedCutout = {
  id: string;
  /** Public URL of a PNG or WebP cutout with a real alpha channel. */
  src: string;
  alt: string;
};

/** Approved hangs only. Empty until cleaned cutouts arrive. */
export const FRAMED_WALL_HANGS: readonly FramedCutout[] = [];

const CUTOUT_EXT = /\.(png|webp)(?:[?#].*)?$/i;

export function isFramedCutoutSrc(src: string): boolean {
  return CUTOUT_EXT.test(src.trim());
}

export function hangableFramedCutouts(
  hangs: readonly FramedCutout[] = FRAMED_WALL_HANGS,
): FramedCutout[] {
  return hangs.filter(
    (hang) => hang.id.trim() !== '' && hang.src.trim() !== '' && isFramedCutoutSrc(hang.src),
  );
}

export function framedInquiryPrefill(hang: Pick<FramedCutout, 'id' | 'alt'>): {
  subject: string;
  message: string;
} {
  const label = hang.alt.trim() || hang.id;
  return {
    subject: `About ${label}`,
    message: `I'd like to inquire about this framed piece: ${label}.`,
  };
}
