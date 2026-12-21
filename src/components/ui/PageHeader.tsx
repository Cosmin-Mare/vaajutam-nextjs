import type { ReactNode } from "react";

type Props = {
  title: string;
  lead?: ReactNode;
  /** Optional photo shown beside the title on wide screens, above it on phones. */
  image?: { src: string; alt: string; srcSet?: string };
  children?: ReactNode;
};

/** Top of every inner page: one h1, a short lead and, optionally, a photo. */
export function PageHeader({ title, lead, image, children }: Props) {
  return (
    <section className={`page-header${image ? " page-header--photo" : ""}`}>
      <div className="page-header-inner">
        <div className="page-header-text">
          <h1>{title}</h1>
          {lead ? <div className="page-header-lead">{lead}</div> : null}
          {children}
        </div>
        {image ? (
          <div className="page-header-photo">
            <img
              src={image.src}
              srcSet={image.srcSet}
              sizes="(max-width: 760px) 100vw, 560px"
              alt={image.alt}
              fetchPriority="high"
              decoding="async"
            />
          </div>
        ) : null}
      </div>
    </section>
  );
}
