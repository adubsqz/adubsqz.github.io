import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FRAMED_WORKS } from '../framed-wall';
import LoftGalleryView from './LoftGalleryView';
import LoftInspectModal from './LoftInspectModal';

describe('LoftGalleryView', () => {
  it('renders the Blue Living Room with watermarked works and swipe controls, without room tabs or lighting', () => {
    render(<LoftGalleryView />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-ground', 'grain-paper');
    expect(gallery).toHaveAttribute('data-room', 'blue-living');
    expect(gallery).not.toHaveAttribute('data-lighting');
    expect(gallery).toHaveAttribute('data-finish', 'matte-black');

    const works = screen.getAllByTestId('loft-framed-work');
    expect(works.length).toBeGreaterThanOrEqual(7);
    expect(works[0]).toHaveAttribute('data-highlighted', 'true');
    expect(screen.queryByTestId('loft-trainer')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('framed-water-stamp').length).toBe(works.length);
    expect(screen.getByTestId('room-prev-btn')).toBeDisabled();
    expect(screen.getByTestId('room-next-btn')).not.toBeDisabled();
    expect(screen.queryByRole('navigation', { name: /rooms/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/window light/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('lighting-toggle-auto')).not.toBeInTheDocument();
    expect(screen.queryByTestId('finish-toggle-matte-black')).not.toBeInTheDocument();
    expect(screen.queryByTestId('work-quick-jump-1')).not.toBeInTheDocument();
    expect(screen.queryByText(/acrylic/i)).not.toBeInTheDocument();
  });

  it('switches cleanly between Blue Living Room, Two-Story Loft, and Yellow Chair Room', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView />);

    const gallery = screen.getByTestId('loft-gallery');
    expect(gallery).toHaveAttribute('data-room', 'blue-living');

    await user.click(screen.getByTestId('room-next-btn'));
    expect(gallery).toHaveAttribute('data-room', 'two-story-loft');
    expect(screen.getAllByTestId('loft-framed-work').length).toBeGreaterThanOrEqual(7);
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/02 · Two-Story Loft/i);
    expect(screen.getByTestId('room-prev-btn')).not.toBeDisabled();
    expect(screen.getByTestId('room-next-btn')).not.toBeDisabled();

    await user.click(screen.getByTestId('room-next-btn'));
    expect(gallery).toHaveAttribute('data-room', 'yellow-chair');
    expect(screen.getByTestId('room-location-badge')).toHaveTextContent(/03 · Yellow Chair Room/i);
    expect(screen.getByRole('img', { name: /hi-fi stereo/i })).toBeInTheDocument();
    expect(screen.getByTestId('room-next-btn')).toBeDisabled();

    await user.click(screen.getByTestId('room-prev-btn'));
    expect(gallery).toHaveAttribute('data-room', 'two-story-loft');
  });

  it('opens a larger inspect dialog with two finishes, no Buy now, and purchase contact copy', async () => {
    const user = userEvent.setup();
    render(<LoftGalleryView />);

    await user.click(screen.getByTestId('room-next-btn'));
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
    expect(within(dialog).queryByText(/two-story loft · wall/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/print quote/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByTestId('inspect-buy-now')).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/acrylic/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/adubsqz@gmail\.com/i)).not.toBeInTheDocument();
    expect(within(dialog).getByTestId('inspect-finish-matte-black')).toBeInTheDocument();
    expect(within(dialog).getByTestId('inspect-finish-studio-white')).toBeInTheDocument();
    expect(within(dialog).getByTestId('inspect-contact-me')).toHaveTextContent(
      /contact me to purchase/i,
    );

    await user.click(within(dialog).getByTestId('room-scale-toggle'));
    expect(within(dialog).getByTestId('room-scale-stage')).toBeInTheDocument();
    expect(within(dialog).getByTestId('room-scale-frame')).toBeInTheDocument();

    await user.click(within(dialog).getByTestId('inspect-finish-studio-white'));
    expect(screen.getByTestId('loft-gallery')).toHaveAttribute('data-finish', 'studio-white');

    const loam = screen.getAllByTestId('loft-framed-work').find(
      (node) => node.getAttribute('data-work-id') === 'loft-loam-relief',
    );
    expect(loam).toBeTruthy();
    await user.click(within(dialog).getByRole('button', { name: /close inspect dialog/i }));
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
    render(<LoftGalleryView />);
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

  it('keeps inspect purchase contact free of Buy now even when a piece defines buyUrl', () => {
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
      />,
    );

    expect(screen.queryByTestId('inspect-buy-now')).not.toBeInTheDocument();
    expect(screen.getByTestId('inspect-contact-me')).toHaveTextContent(/contact me to purchase/i);
    expect(screen.queryByText(/acrylic/i)).not.toBeInTheDocument();
  });
});
