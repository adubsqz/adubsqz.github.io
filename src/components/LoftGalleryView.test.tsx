import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRAMED_WORKS } from '../framed-wall';
import LoftGalleryView from './LoftGalleryView';
import LoftInspectModal from './LoftInspectModal';

describe('LoftGalleryView', () => {
  it('renders the Blue Living Room with many watermarked manifest works, swipe controls, and local lighting', () => {
    const morning = new Date(2026, 6, 1, 9, 30);
    render(<LoftGalleryView now={morning} />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-ground', 'grain-paper');
    expect(gallery).toHaveAttribute('data-room', 'blue-living');
    expect(gallery).toHaveAttribute('data-lighting', 'morning');
    expect(gallery).toHaveAttribute('data-finish', 'matte-black');

    const works = screen.getAllByTestId('loft-framed-work');
    expect(works.length).toBeGreaterThanOrEqual(7);
    expect(works[0]).toHaveAttribute('data-highlighted', 'true');
    expect(screen.queryByTestId('loft-trainer')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('framed-water-stamp').length).toBe(works.length);
    expect(screen.getByTestId('room-prev-btn')).toBeDisabled();
    expect(screen.getByTestId('room-next-btn')).not.toBeDisabled();
  });

  it('switches cleanly between Blue Living Room, Two-Story Loft, and Yellow Chair Room', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView now={new Date(2026, 6, 1, 16, 30)} />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-room', 'blue-living');

    await user.click(screen.getByTestId('room-tab-two-story-loft'));
    expect(gallery).toHaveAttribute('data-room', 'two-story-loft');
    expect(screen.getAllByTestId('loft-framed-work').length).toBeGreaterThanOrEqual(7);
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/02 · Two-Story Loft/i);
    expect(screen.getByTestId('room-prev-btn')).not.toBeDisabled();
    expect(screen.getByTestId('room-next-btn')).not.toBeDisabled();

    await user.click(screen.getByTestId('room-next-btn'));
    expect(gallery).toHaveAttribute('data-room', 'yellow-chair');
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/03 · Yellow Chair Room/i);
    expect(screen.getByTestId('room-next-btn')).toBeDisabled();

    await user.click(screen.getByTestId('room-prev-btn'));
    expect(gallery).toHaveAttribute('data-room', 'two-story-loft');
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

    await user.click(screen.getByTestId('finish-toggle-studio-white'));
    expect(gallery).toHaveAttribute('data-finish', 'studio-white');

    await user.click(screen.getByTestId('finish-toggle-acrylic'));
    expect(gallery).toHaveAttribute('data-finish', 'acrylic');
  });

  it('highlights a picture, opens it larger, and connects Buy/Contact', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView now={new Date(2026, 6, 1, 17, 30)} />);

    await user.click(screen.getByTestId('room-tab-two-story-loft'));
    const works = screen.getAllByTestId('loft-framed-work');
    expect(works[0]).toHaveAttribute('data-highlighted', 'true');

    await user.click(works[1]);
    expect(works[1]).toHaveAttribute('data-highlighted', 'true');
    expect(screen.queryByTestId('loft-inspect-dialog')).not.toBeInTheDocument();

    await user.click(works[1]);
    const dialog = await screen.findByTestId('loft-inspect-dialog');
    expect(within(dialog).getByTestId('inspect-dimensions')).toHaveTextContent('12″ × 16″ (L × W)');
    expect(within(dialog).getByTestId('inspect-format')).toHaveTextContent('Singular');
    expect(within(dialog).getByTestId('close-inspect-stage')).toBeInTheDocument();

    await user.click(within(dialog).getByTestId('room-scale-toggle'));
    expect(within(dialog).getByTestId('room-scale-stage')).toBeInTheDocument();
    expect(within(dialog).getByTestId('room-scale-frame')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^matte black$/i }));
    expect(screen.getByTestId('loft-gallery')).toHaveAttribute('data-finish', 'matte-black');

    await user.click(within(dialog).getByTestId('inspect-buy-now'));
    expect(await screen.findByRole('dialog', { name: /request a print quote/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    const loam = screen.getAllByTestId('loft-framed-work').find(
      (node) => node.getAttribute('data-work-id') === 'loft-loam-relief',
    );
    expect(loam).toBeTruthy();
    await user.click(loam!);
    await user.click(loam!);
    const secondDialog = await screen.findByTestId('loft-inspect-dialog');
    await user.click(within(secondDialog).getByTestId('inspect-contact-me'));
    const contactDialog = await screen.findByRole('dialog', { name: /contact/i });
    expect(within(contactDialog).getByLabelText(/subject/i)).toHaveValue(
      'Framed work inquiry: Loam — Stone Relief',
    );
  });

  it('supports arrow-key room changes, swipe, and highlight-then-open', async () => {
    render(<LoftGalleryView now={new Date(2026, 6, 1, 18, 0)} />);
    const gallery = screen.getByTestId('loft-gallery');
    const stage = screen.getByTestId('loft-stage');

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(gallery).toHaveAttribute('data-room', 'two-story-loft');
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(gallery).toHaveAttribute('data-room', 'blue-living');

    fireEvent.pointerDown(stage, { clientX: 420, clientY: 240, button: 0, pointerType: 'touch' });
    fireEvent.pointerUp(stage, { clientX: 280, clientY: 246, button: 0, pointerType: 'touch' });
    expect(gallery).toHaveAttribute('data-room', 'two-story-loft');

    fireEvent.keyDown(window, { key: 'ArrowDown' });
    const works = screen.getAllByTestId('loft-framed-work');
    expect(works[1]).toHaveAttribute('data-highlighted', 'true');

    fireEvent.keyDown(window, { key: 'Enter' });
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
        finish="matte-black"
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
});
