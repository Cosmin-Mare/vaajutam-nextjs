type Props = { photos: string[]; title: string };

/** Photo grid for a project or news post; the first photo spans two columns. */
export function PhotoGallery({ photos, title }: Props) {
  if (photos.length === 0) return null;
  return (
    <section className="photo-gallery" aria-label="Fotografii">
      <div className="photo-gallery-grid">
        {photos.map((src, i) => (
          <a className="photo-gallery-item" href={src} key={src} target="_blank" rel="noreferrer">
            <img src={src} alt={`${title}, fotografia ${i + 1}`} loading="lazy" decoding="async" />
          </a>
        ))}
      </div>
    </section>
  );
}
