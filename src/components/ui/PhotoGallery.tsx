import { mediaAt, responsiveMedia } from "@/lib/media-variants";

type Props = { photos: string[]; title: string };

/** Photo grid for a project or news post; the first photo spans two columns. */
export function PhotoGallery({ photos, title }: Props) {
  if (photos.length === 0) return null;
  return (
    <section className="photo-gallery" aria-label="Fotografii">
      <div className="photo-gallery-grid">
        {photos.map((src, i) => {
          const img = responsiveMedia(src, [320, 480, 640, 960], 640);
          return (
            <a
              className="photo-gallery-item"
              href={mediaAt(src, 1280)}
              key={src}
              target="_blank"
              rel="noreferrer"
            >
              <img
                src={img.src}
                srcSet={img.srcSet}
                sizes={i === 0 ? "(max-width: 760px) 100vw, 640px" : "(max-width: 760px) 50vw, 320px"}
                alt={`${title}, fotografia ${i + 1}`}
                loading="lazy"
                decoding="async"
              />
            </a>
          );
        })}
      </div>
    </section>
  );
}
