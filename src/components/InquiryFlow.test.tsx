import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data')>();
  const fixture = {
    id: 'fixture-1',
    src: '/photos/still-life/bw/fixture-inquiry.jpg',
    alt: 'Photograph fixture_inquiry',
    caption: '',
  };
  return {
    ...actual,
    COLLECTIONS: [
      { ...actual.COLLECTIONS[0], photos: [fixture] },
      { ...actual.COLLECTIONS[1], photos: [] },
    ],
  };
});

import GalleryView from './GalleryView';
import { contactPrefillForPhoto } from '../inquireStatic';

const fixturePhoto = {
  id: 'fixture-1',
  alt: 'Photograph fixture_inquiry',
};

/**
 * Invoice/licensing flow still lives on GalleryView lightbox.
 * Work shell on develop is the horseshoe (MakersSpaceView); these tests keep
 * the quote-sheet contract covered against GalleryView until the horseshoe
 * lightbox gains the same CTAs.
 */
describe('Lightbox invoice flow (functional)', () => {
  beforeEach(() => {
    const location = window.location;
    delete (window as unknown as { location?: Location }).location;
    (window as unknown as { location: Location }).location = {
      ...location,
      href: '',
    } as Location;
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it(
    'opens Request Invoice from a lightbox and submits via mailto:adubsqz@gmail.com',
    async () => {
    const user = userEvent.setup();
    render(<GalleryView />);

    await user.click(await screen.findByRole('button', { name: /open photo/i }));
    const lightbox = await screen.findByRole('dialog', { name: /image lightbox/i });
    expect(lightbox).toBeInTheDocument();
    expect(within(lightbox).getByRole('button', { name: /request a print quote/i })).toBeInTheDocument();
    expect(within(lightbox).queryByText(/tearsheet/i)).not.toBeInTheDocument();

    await user.click(within(lightbox).getByRole('button', { name: /request a print quote/i }));

    const invoice = await screen.findByRole('dialog', { name: /request a print quote/i });
    expect(invoice).toBeInTheDocument();
    expect(screen.getByLabelText(/shipping address/i)).toBeInTheDocument();
    const printSize = screen.getByLabelText(/print size/i);
    expect(printSize).toBeInTheDocument();
    expect(printSize).toHaveDisplayValue(/8″ × 10″/);
    expect(printSize).not.toContainHTML('16″ × 20″');
    expect(printSize).toContainHTML('custom');
    expect(screen.getByText(/inquire via email for more sizing options/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/shipping address/i), '123 Main St\nNew York, NY 10001');
    await user.click(screen.getByRole('button', { name: /send quote request/i }));

    expect(window.location.href).toContain('mailto:adubsqz@gmail.com');
    expect(window.location.href).toContain(encodeURIComponent(fixturePhoto.id));
    expect(window.location.href).not.toMatch(/stripe/i);
    expect(screen.queryByText(/stripe/i)).not.toBeInTheDocument();
    expect(await screen.findByText(/finish in your mail app/i)).toBeInTheDocument();
  });

  it('posts lightbox Request Invoice to Web3Forms when the access key is set', async () => {
    vi.stubEnv('VITE_WEB3FORMS_ACCESS_KEY', 'wk');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(<GalleryView />);

    await user.click(await screen.findByRole('button', { name: /open photo/i }));
    const lightbox = await screen.findByRole('dialog', { name: /image lightbox/i });
    await user.click(within(lightbox).getByRole('button', { name: /request a print quote/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Jane Doe');
    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/shipping address/i), '123 Main St');
    await user.click(screen.getByRole('button', { name: /send quote request/i }));

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.web3forms.com/submit',
      expect.objectContaining({ method: 'POST' }),
    );
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.subject).toMatch(/print inquiry/i);
    expect(body.message).toContain(fixturePhoto.id);
    expect(JSON.stringify(fetchMock.mock.calls)).not.toMatch(/stripe/i);
    expect(window.location.href).not.toMatch(/^mailto:/);
    expect(window.location.href).not.toMatch(/stripe/i);
    expect(await screen.findByText(/quote request sent/i)).toBeInTheDocument();
  });

  it('opens Contact from Licensing or hire with photo prefill', async () => {
    const user = userEvent.setup();
    render(<GalleryView />);
    const prefill = contactPrefillForPhoto(fixturePhoto);

    await user.click(await screen.findByRole('button', { name: /open photo/i }));
    const lightbox = await screen.findByRole('dialog', { name: /image lightbox/i });
    await user.click(within(lightbox).getByRole('button', { name: /licensing or hire/i }));

    const contact = await screen.findByRole('dialog', { name: /contact/i });
    expect(contact).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /request a print quote/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/shipping address/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/subject/i)).toHaveValue(prefill.subject);
    expect(screen.getByLabelText(/message/i)).toHaveValue(prefill.message);
  });
});
