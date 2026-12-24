import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FramedWallView from './FramedWallView';
import type { FramedCutout } from '../framed-wall';

const fixtureHangs: FramedCutout[] = [
  { id: 'left', src: '/photos/framed/left.png', alt: 'Left frame' },
  { id: 'right', src: '/photos/framed/right.webp', alt: 'Right frame' },
];

describe('FramedWallView', () => {
  it('shows an empty grain wall with no placeholder artwork', () => {
    const { container } = render(<FramedWallView />);
    expect(screen.getByTestId('framed-wall')).toHaveAttribute('data-ground', 'grain-paper');
    expect(screen.getByTestId('framed-wall-empty')).toHaveTextContent(
      /the framed work is being photographed/i,
    );
    expect(screen.queryAllByTestId('framed-piece')).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(screen.queryByText(/cart|checkout|\$|price/i)).not.toBeInTheDocument();
  });

  it('skips JPEG hangs so room shots never appear on the wall', () => {
    render(
      <FramedWallView
        hangs={[{ id: 'room', src: '/photos/framed/room.jpg', alt: 'Room shot' }]}
      />,
    );
    expect(screen.getByTestId('framed-wall-empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /open frame/i })).not.toBeInTheDocument();
  });

  it('hangs each cutout from its own nail and wire and opens inquiry', async () => {
    const user = userEvent.setup();
    const { container } = render(<FramedWallView hangs={fixtureHangs} />);

    expect(screen.queryByTestId('framed-wall-empty')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('framed-piece')).toHaveLength(2);
    expect(screen.getAllByTestId('framed-nail')).toHaveLength(2);
    expect(container.querySelectorAll('.framed-wall__wire')).toHaveLength(2);

    const cutouts = container.querySelectorAll('.framed-wall__cutout');
    expect(cutouts).toHaveLength(2);
    for (const img of cutouts) {
      expect(img).toHaveClass('framed-wall__cutout');
      expect(img.getAttribute('src')).toMatch(/\.(png|webp)$/);
    }

    await user.click(screen.getByRole('button', { name: /open frame: left frame/i }));
    const lightbox = await screen.findByTestId('framed-lightbox');
    expect(within(lightbox).getByRole('img', { name: /left frame/i })).toBeInTheDocument();
    expect(within(lightbox).queryByRole('img', { name: /right frame/i })).not.toBeInTheDocument();
    expect(within(lightbox).getByRole('button', { name: /^inquire$/i })).toBeInTheDocument();
    expect(within(lightbox).queryByText(/cart|checkout|price/i)).not.toBeInTheDocument();

    await user.click(within(lightbox).getByRole('button', { name: /^inquire$/i }));
    expect(await screen.findByRole('dialog', { name: /contact/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/subject/i)).toHaveValue('About Left frame');
  });
});
