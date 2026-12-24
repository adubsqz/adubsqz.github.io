import { describe, expect, it } from 'vitest';
import {
  FRAMED_WALL_HANGS,
  framedInquiryPrefill,
  hangableFramedCutouts,
  isFramedCutoutSrc,
} from './framed-wall';

describe('framed wall hang list', () => {
  it('stays empty until cleaned cutouts are approved', () => {
    expect(FRAMED_WALL_HANGS).toEqual([]);
    expect(hangableFramedCutouts()).toEqual([]);
  });

  it('accepts PNG and WebP cutout URLs and rejects room JPEGs', () => {
    expect(isFramedCutoutSrc('/photos/framed/piece.png')).toBe(true);
    expect(isFramedCutoutSrc('/photos/framed/piece.webp?v=1')).toBe(true);
    expect(isFramedCutoutSrc('/photos/still-life/color/cheers.jpg')).toBe(false);
    expect(isFramedCutoutSrc('/media/framed-refs/mosaic-ref.jpg')).toBe(false);
  });

  it('hangs only approved PNG or WebP cutouts', () => {
    const hangs = hangableFramedCutouts([
      { id: 'ok-png', src: '/photos/framed/ok.png', alt: 'Ok PNG' },
      { id: 'ok-webp', src: '/photos/framed/ok.webp', alt: 'Ok WebP' },
      { id: 'jpeg', src: '/photos/framed/room.jpg', alt: 'Room JPEG' },
      { id: '', src: '/photos/framed/blank.png', alt: 'Blank id' },
    ]);
    expect(hangs.map((hang) => hang.id)).toEqual(['ok-png', 'ok-webp']);
  });

  it('prefills inquiry copy for one framed piece', () => {
    expect(framedInquiryPrefill({ id: 'piece-1', alt: 'Window study' })).toEqual({
      subject: 'About Window study',
      message: "I'd like to inquire about this framed piece: Window study.",
    });
  });
});
