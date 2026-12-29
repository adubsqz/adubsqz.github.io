import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRAMED_WORKS } from '../framed-wall';
import LoftGalleryView from './LoftGalleryView';
import LoftInspectModal from './LoftInspectModal';
import LoftTrainerSprite from './LoftTrainerSprite';

describe('LoftGalleryView', () => {
  it('renders the Living Room with four watermarked manifest works, connected room tabs, and local lighting', () => {
    const morning = new Date(2026, 6, 1, 9, 30);
    render(<LoftGalleryView now={morning} />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-ground', 'grain-paper');
    expect(gallery).toHaveAttribute('data-room', 'living');
    expect(gallery).toHaveAttribute('data-lighting', 'morning');
    expect(gallery).toHaveAttribute('data-finish', 'oak');

    const works = screen.getAllByTestId('loft-framed-work');
    expect(works).toHaveLength(4);
    expect(screen.getByTestId('loft-trainer')).toBeInTheDocument();
    expect(screen.getAllByTestId('framed-water-stamp').length).toBe(4);

    expect(screen.getByTestId('room-doorway-right')).toBeInTheDocument();
    expect(screen.getByTestId('room-doorway-down')).toBeInTheDocument();
    expect(screen.queryByTestId('room-doorway-left')).not.toBeInTheDocument();
    expect(screen.queryByTestId('room-doorway-up')).not.toBeInTheDocument();
  });

  it('switches cleanly between Living Room, Gallery, Bedroom, and Reading Room', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView now={new Date(2026, 6, 1, 16, 30)} />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-room', 'living');

    await user.click(screen.getByTestId('room-tab-gallery'));
    expect(gallery).toHaveAttribute('data-room', 'gallery');
    expect(screen.getAllByTestId('loft-framed-work')).toHaveLength(4);
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/02 · Gallery/i);
    expect(screen.getByTestId('room-doorway-left')).toBeInTheDocument();
    expect(screen.getByTestId('room-doorway-down')).toBeInTheDocument();
    expect(screen.getAllByTestId('framed-water-stamp').length).toBe(6);

    await user.click(screen.getByTestId('room-tab-bedroom'));
    expect(gallery).toHaveAttribute('data-room', 'bedroom');
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/03 · Bedroom/i);
    expect(screen.getByTestId('room-doorway-up')).toBeInTheDocument();
    expect(screen.getByTestId('room-doorway-right')).toBeInTheDocument();

    await user.click(screen.getByTestId('room-tab-reading'));
    expect(gallery).toHaveAttribute('data-room', 'reading');
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/04 · Reading Room/i);
    expect(screen.getByTestId('room-doorway-left')).toBeInTheDocument();
    expect(screen.getByTestId('room-doorway-up')).toBeInTheDocument();
  });

  it('toggles time-of-day window lighting and frame finish live', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView now={new Date(2026, 6, 1, 10, 0)} />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-lighting', 'morning');

    await user.click(screen.getByTestId('lighting-toggle-golden-hour'));
    expect(gallery).toHaveAttribute('data-lighting', 'golden-hour');

    await user.click(screen.getByTestId('lighting-toggle-evening'));
    expect(gallery).toHaveAttribute('data-lighting', 'evening');

    await user.click(screen.getByTestId('lighting-toggle-auto'));
    expect(gallery).toHaveAttribute('data-lighting', 'morning');

    await user.click(screen.getByTestId('finish-toggle-matte-black'));
    expect(gallery).toHaveAttribute('data-finish', 'matte-black');

    await user.click(screen.getByTestId('finish-toggle-gold'));
    expect(gallery).toHaveAttribute('data-finish', 'gold');
  });

  it('opens the double-bordered inspect panel, toggles true-to-scale 84-inch sofa preview, and connects Buy/Contact', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView now={new Date(2026, 6, 1, 17, 30)} />);

    await user.click(screen.getByTestId('room-tab-gallery'));
    expect(screen.getByTestId('trainer-interact-cue')).toBeInTheDocument();
    await user.click(screen.getAllByTestId('loft-framed-work')[2]);

    const dialog = await screen.findByTestId('loft-inspect-dialog');
    expect(within(dialog).getByTestId('inspect-dimensions')).toHaveTextContent('30″ × 12″ (L × W)');
    expect(within(dialog).getByTestId('inspect-format')).toHaveTextContent('Triptych');
    expect(within(dialog).getByTestId('close-inspect-stage')).toBeInTheDocument();
    expect(within(dialog).getAllByTestId('framed-water-stamp').length).toBeGreaterThanOrEqual(3);

    await user.click(within(dialog).getByTestId('room-scale-toggle'));
    expect(within(dialog).getByTestId('room-scale-stage')).toBeInTheDocument();
    expect(within(dialog).getByTestId('room-scale-frame')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^matte black$/i }));
    expect(screen.getByTestId('loft-gallery')).toHaveAttribute('data-finish', 'matte-black');

    await user.click(within(dialog).getByTestId('inspect-buy-now'));
    expect(await screen.findByRole('dialog', { name: /request a print quote/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    await user.click(screen.getAllByTestId('loft-framed-work')[3]);
    const mosaicDialog = await screen.findByTestId('loft-inspect-dialog');
    expect(within(mosaicDialog).getByTestId('inspect-format')).toHaveTextContent('Mosaic');
    expect(within(mosaicDialog).getByText(/brick-gothic-church\.jpg/i)).toBeInTheDocument();
    await user.click(within(mosaicDialog).getByTestId('inspect-contact-me'));
    const contactDialog = await screen.findByRole('dialog', { name: /contact/i });
    expect(within(contactDialog).getByLabelText(/subject/i)).toHaveValue(
      'Framed work inquiry: Brick Gothic Church — Mosaic Slot',
    );
  });

  it('supports keyboard walk + Space inspect and click-to-walk on the floor', async () => {
    render(<LoftGalleryView now={new Date(2026, 6, 1, 18, 0)} />);
    const stage = screen.getByTestId('loft-stage');
    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 1200,
      height: 675,
      right: 1200,
      bottom: 675,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent.click(stage, { clientX: 600, clientY: 580 });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyUp(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: ' ' });
    expect(await screen.findByTestId('loft-inspect-dialog')).toBeInTheDocument();
  });

  it('renders an external Buy now link when a piece defines buyUrl', () => {
    const workWithLink = {
      ...FRAMED_WORKS[0],
      buyUrl: 'https://www.etsy.com/listing/123456/loam-framed-print',
    };
    render(
      <LoftInspectModal
        work={workWithLink}
        finish="oak"
        onFinishChange={vi.fn()}
        onClose={vi.fn()}
        onContact={vi.fn()}
        onInquire={vi.fn()}
      />,
    );

    const buyLink = screen.getByTestId('inspect-buy-now');
    expect(buyLink.tagName).toBe('A');
    expect(buyLink).toHaveAttribute('href', workWithLink.buyUrl);
    expect(buyLink).toHaveAttribute('target', '_blank');
  });

  it('renders all four animated pixel-art trainer directions cleanly', () => {
    const { rerender } = render(
      <LoftTrainerSprite direction="down" walkFrame={0} nearbyTitle={null} />,
    );
    expect(screen.getByTestId('loft-trainer')).toHaveAttribute('data-direction', 'down');
    rerender(<LoftTrainerSprite direction="up" walkFrame={1} nearbyTitle={null} />);
    expect(screen.getByTestId('loft-trainer')).toHaveAttribute('data-direction', 'up');
    rerender(<LoftTrainerSprite direction="left" walkFrame={2} nearbyTitle={null} />);
    expect(screen.getByTestId('loft-trainer')).toHaveAttribute('data-direction', 'left');
    rerender(<LoftTrainerSprite direction="right" walkFrame={1} nearbyTitle="Loam" />);
    expect(screen.getByTestId('loft-trainer')).toHaveAttribute('data-direction', 'right');
    expect(screen.getByTestId('trainer-interact-cue')).toBeInTheDocument();
  });
});
