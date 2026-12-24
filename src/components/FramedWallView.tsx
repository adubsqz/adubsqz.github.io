import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  FRAMED_WALL_HANGS,
  framedInquiryPrefill,
  hangableFramedCutouts,
  type FramedCutout,
} from '../framed-wall';

const ContactModal = lazy(() => import('./ContactModal'));

type FramedWallViewProps = {
  /** Injectable hang list for tests. Production uses the approved empty list. */
  hangs?: readonly FramedCutout[];
};

function HangHardware() {
  return (
    <span className="framed-wall__hardware" aria-hidden="true">
      <span className="framed-wall__nail" data-testid="framed-nail" />
      <svg className="framed-wall__wire" viewBox="0 0 80 28" focusable="false">
        <path d="M40 3 L10 26" />
        <path d="M40 3 L70 26" />
      </svg>
    </span>
  );
}

function FramedLightbox({
  hang,
  onClose,
  onInquire,
}: {
  hang: FramedCutout;
  onClose: () => void;
  onInquire: () => void;
}) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return createPortal(
    <div
      className="framed-wall__lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={hang.alt}
      data-testid="framed-lightbox"
      onClick={onClose}
    >
      <button
        type="button"
        className="framed-wall__lightbox-close"
        aria-label="Close"
        onClick={onClose}
      >
        Close
      </button>
      <div className="framed-wall__lightbox-stage" onClick={(event) => event.stopPropagation()}>
        <img
          src={hang.src}
          alt={hang.alt}
          className="framed-wall__lightbox-img"
          draggable={false}
        />
        <button type="button" className="framed-wall__inquire" onClick={onInquire}>
          Inquire
        </button>
      </div>
    </div>,
    document.body,
  );
}

export default function FramedWallView({ hangs = FRAMED_WALL_HANGS }: FramedWallViewProps) {
  const pieces = hangableFramedCutouts(hangs);
  const [active, setActive] = useState<FramedCutout | null>(null);
  const [inquiry, setInquiry] = useState<FramedCutout | null>(null);
  const inquiryPrefill = inquiry ? framedInquiryPrefill(inquiry) : null;

  return (
    <section
      data-testid="framed-wall"
      data-ground="grain-paper"
      className="framed-wall"
      aria-label="Framed work"
    >
      {pieces.length === 0 ? (
        <p className="framed-wall__empty" data-testid="framed-wall-empty">
          The framed work is being photographed.
        </p>
      ) : (
        <div className="framed-wall__hangs">
          {pieces.map((hang) => (
            <button
              key={hang.id}
              type="button"
              className="framed-wall__piece"
              data-testid="framed-piece"
              aria-label={`Open frame: ${hang.alt}`}
              onClick={() => setActive(hang)}
            >
              <HangHardware />
              <img
                src={hang.src}
                alt=""
                className="framed-wall__cutout"
                draggable={false}
              />
            </button>
          ))}
        </div>
      )}

      {active && (
        <FramedLightbox
          hang={active}
          onClose={() => setActive(null)}
          onInquire={() => {
            setInquiry(active);
            setActive(null);
          }}
        />
      )}

      {inquiry && inquiryPrefill && (
        <Suspense fallback={null}>
          <ContactModal
            initialSubject={inquiryPrefill.subject}
            initialMessage={inquiryPrefill.message}
            onClose={() => setInquiry(null)}
          />
        </Suspense>
      )}
    </section>
  );
}
