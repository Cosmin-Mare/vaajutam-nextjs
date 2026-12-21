import { cachedMediaUrl } from "@/lib/cached-media-url";
import { mediaAt } from "@/lib/media-variants";
import type { SponsorPartner } from "@/lib/types";

export function SponsorTile({ row }: { row: SponsorPartner }) {
  const inner = (
    <>
      <span className="partner-logo">
        {row.logoUrl ? (
          <img src={mediaAt(cachedMediaUrl(row.logoUrl), 320)} alt="" loading="lazy" decoding="async" />
        ) : null}
      </span>
      <span className="partner-name">{row.name}</span>
    </>
  );
  return (
    <li className="partner-tile">
      {row.websiteUrl ? (
        <a href={row.websiteUrl} target="_blank" rel="noopener noreferrer">
          {inner}
        </a>
      ) : (
        <div>{inner}</div>
      )}
    </li>
  );
}

export function ParteneriGrids({
  sponsors,
  partners,
}: {
  sponsors: SponsorPartner[];
  partners: SponsorPartner[];
}) {
  return (
    <>
      <section className="listing" aria-labelledby="sponsori">
        <div className="section-inner">
          <h2 className="listing-title" id="sponsori">
            Sponsori
          </h2>
          <ul className="partner-grid">
            {sponsors.map((row) => (
              <SponsorTile key={row.id} row={row} />
            ))}
          </ul>
        </div>
      </section>
      <section className="listing" aria-labelledby="parteneri">
        <div className="section-inner">
          <h2 className="listing-title" id="parteneri">
            Parteneri
          </h2>
          <ul className="partner-grid">
            {partners.map((row) => (
              <SponsorTile key={row.id} row={row} />
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
