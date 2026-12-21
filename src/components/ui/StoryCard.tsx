import Link from "next/link";
import { plainLetters } from "@/lib/content";
import { responsiveMedia } from "@/lib/media-variants";

type Props = {
  href: string;
  title: string;
  image: string;
  /** Short line under the title, e.g. a date or the project kind. */
  meta?: string;
  /** One or two sentences under the title. */
  text?: string;
  eager?: boolean;
  headingLevel?: "h2" | "h3";
  /** Project posters are 16:9; news photos read better at 4:3. */
  wide?: boolean;
};

/** Photo-led card for a project or a news post. The whole card is one link. */
export function StoryCard({ href, title, image, meta, text, eager, headingLevel = "h3", wide }: Props) {
  const Heading = headingLevel;
  const img = responsiveMedia(image, [320, 480, 640, 960], 640);
  return (
    <Link className={`story-card${wide ? " story-card--wide" : ""}`} href={href}>
      <span className="story-card-photo">
        <img
          src={img.src}
          srcSet={img.srcSet}
          sizes={wide ? "(max-width: 760px) 100vw, 580px" : "(max-width: 760px) 100vw, 380px"}
          alt=""
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          decoding="async"
        />
      </span>
      {meta ? <span className="story-card-meta">{meta}</span> : null}
      <Heading className="story-card-title">{plainLetters(title)}</Heading>
      {text ? <span className="story-card-text">{text}</span> : null}
    </Link>
  );
}
