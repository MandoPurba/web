export interface Testimonial {
  /** Their words, verbatim. */
  quote: string;
  name: string;
  /** Their role and organisation, e.g. "Engineering Manager, DTD Universitas Terbuka". */
  role: string;
  /** How we worked together, e.g. "My manager", "Client". */
  relation: string;
  /** Where it can be checked (e.g. the LinkedIn recommendation); null = not public. */
  source: string | null;
}

/**
 * Real quotes only, used with the person's permission. Never write or paraphrase one.
 * Empty = the section is not rendered and Contact keeps chapter 07.
 */
export const testimonials: Testimonial[] = [];

/** Testimonials sit between Toolbox (06) and Contact, which moves up one chapter when they show. */
export const testimonialsChapter = 7;
export const contactChapter = testimonials.length > 0 ? 8 : 7;
