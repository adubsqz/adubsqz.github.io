/** Blog-style Lab entries for non-photo builds. Newest first. */

export type LabPostStatus = 'under-construction' | 'notes' | 'shipped';

export interface LabPost {
  slug: string;
  title: string;
  /** ISO date (YYYY-MM-DD) for the entry. */
  date: string;
  status: LabPostStatus;
  /** One-line lead under the title. */
  excerpt: string;
  /** Paragraphs of body copy. */
  body: string[];
}

export const LAB_POSTS: LabPost[] = [
  {
    slug: 'suitcase-speaker',
    title: 'Suitcase speaker',
    date: '2026-04-17',
    status: 'under-construction',
    excerpt: 'A portable amp built into a trunk — under construction in the Lab.',
    body: [
      'The brief is simple and slightly unhinged: take a hard-shell suitcase (or a small trunk), keep the travel bones, and turn the cavity into a battery-powered speaker you can haul to a porch, a park, or a darkroom party.',
      'Work so far is skeleton-stage — enclosure layout, driver placement, and how the lid stays a lid instead of becoming a rattle chamber. No finished tone stack yet. No shipping date. This page is the lab notebook until the first listenable build exists.',
      'When there is something to hear (and photograph without lying), this entry gets an update. Until then: under construction, grain paper, soldering iron optional.',
    ],
  },
];

export function labStatusLabel(status: LabPostStatus): string {
  switch (status) {
    case 'under-construction':
      return 'Under construction';
    case 'notes':
      return 'Notes';
    case 'shipped':
      return 'Shipped';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

export function formatLabDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}
