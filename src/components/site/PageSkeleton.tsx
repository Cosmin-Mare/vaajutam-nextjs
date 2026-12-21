/** Placeholder shown in place of the page while a slow client-side navigation loads. */
export function PageSkeleton() {
  return (
    <div className="page-skeleton" aria-busy="true" aria-live="polite">
      <span className="visually-hidden">Se încarcă pagina…</span>
      <div className="page-skeleton-head">
        <div className="page-skeleton-inner">
          <span className="va-skel page-skeleton-title" />
          <span className="va-skel page-skeleton-line" />
          <span className="va-skel page-skeleton-line page-skeleton-line--short" />
        </div>
      </div>
      <div className="page-skeleton-inner page-skeleton-grid">
        {[0, 1, 2].map((i) => (
          <div className="page-skeleton-card" key={i}>
            <span className="va-skel page-skeleton-photo" />
            <span className="va-skel page-skeleton-line page-skeleton-line--short" />
            <span className="va-skel page-skeleton-line" />
          </div>
        ))}
      </div>
    </div>
  );
}
