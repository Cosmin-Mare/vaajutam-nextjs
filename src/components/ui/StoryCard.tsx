import Link from "next/link";

type Props = {
  href: string;
  title: string;
  image: string;
  /** Short line under the title, e.g. a date or the project kind. */
  meta?: string;
  eager?: boolean;
  headingLevel?: "h2" | "h3";
  /** Project posters are 16:9; news photos read better at 4:3. */
  wide?: boolean;
};

/** Photo-led card for a project or a news post. The whole card is one link. */
export function StoryCard({ href, title, image, meta, eager, headingLevel = "h3", wide }: Props) {
  const Heading = headingLevel;
  return (
    <Link className={`story-card${wide ? " story-card--wide" : ""}`} href={href}>
      <span className="story-card-photo">
        <img src={image} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />
      </span>
      {meta ? <span className="story-card-meta">{meta}</span> : null}
      <Heading className="story-card-title">{title}</Heading>
    </Link>
  );
}
