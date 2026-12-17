import { LAB_POSTS, formatLabDate, labStatusLabel } from '../lab/posts';
import { RightsReservedBlock } from './LicensingDetails';

/**
 * Lab — blog-entry notebook for non-photo builds.
 * Same grain shell as Work / About; melt transition lives in App.
 */
export default function LabView() {
  return (
    <div className="lab-on-grain" data-testid="lab-view">
      <header className="lab-intro space-y-3">
        <p className="grease-pencil">Experiments · non-photo</p>
        <h2 className="font-display text-[2.1rem] leading-[1.15] tracking-tight text-photo-fg sm:text-5xl sm:leading-[1.1]">
          Lab
        </h2>
        <p className="max-w-xl text-base leading-relaxed text-photo-muted sm:text-lg">
          Hardware, speakers, and other wacky builds that do not belong on the horseshoe.
          Notebook entries — not a dashboard.
        </p>
      </header>

      <div className="lab-feed mt-10 space-y-12 sm:mt-14 sm:space-y-16" role="feed" aria-label="Lab posts">
        {LAB_POSTS.map((post) => (
          <article
            key={post.slug}
            id={`lab-${post.slug}`}
            className="lab-entry"
            data-testid={`lab-post-${post.slug}`}
            aria-labelledby={`lab-title-${post.slug}`}
          >
            <div className="lab-entry__meta grease-pencil flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <time dateTime={post.date}>{formatLabDate(post.date)}</time>
              <span aria-hidden="true">·</span>
              <span data-status={post.status}>{labStatusLabel(post.status)}</span>
            </div>
            <h3
              id={`lab-title-${post.slug}`}
              className="mt-2 font-display text-[1.55rem] leading-[1.25] text-photo-fg sm:text-3xl sm:leading-[1.2]"
            >
              {post.title}
            </h3>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-photo-muted sm:text-lg">
              {post.excerpt}
            </p>
            <div className="lab-entry__body mt-5 max-w-2xl space-y-4 border-t border-photo-fg/12 pt-5 text-base leading-relaxed text-photo-fg sm:text-[1.05rem] sm:leading-relaxed">
              {post.body.map((paragraph, index) => (
                <p key={`${post.slug}-p${index}`}>{paragraph}</p>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="mt-14 border-t border-photo-fg/12 pt-6 sm:mt-16">
        <RightsReservedBlock plain className="text-photo-muted [&_a]:text-photo-fg/70" />
      </div>
    </div>
  );
}
