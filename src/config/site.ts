const mediumUsername: string = 'romando.purba125';
const hasMedium = mediumUsername.trim() !== '' && mediumUsername !== 'TODO';
const fullName = 'Romando Purba Sigumonrong';

export const site = {
  name: 'Romando Purba',
  /** Shown in the footer. */
  fullName,
  /** Other names people search for me by (JSON-LD `alternateName`, llms.txt). */
  alternateNames: ['Romando Sigumonrong', fullName],
  /** How I present myself: page titles, OG cards, RSS, the "I'm …" line. */
  role: 'Software Engineer',
  /** My actual job title at `worksFor`: experience, case-study role, JSON-LD `jobTitle`. */
  jobTitle: 'Backend Developer',
  description:
    'Romando Purba is a software engineer who builds and maintains Go and NestJS services on PostgreSQL at Universitas Terbuka, whose platform serves 800K+ students.',
  location: {
    locality: 'Pamulang, South Tangerang',
    region: 'Banten',
    country: 'ID',
    countryName: 'Indonesia',
    timezone: 'UTC+7',
  },
  /** Main stack, in the order it should be named in prose. */
  stack: ['Go', 'NestJS', 'PostgreSQL'],
  /** BCP 47 codes + English names. */
  languages: [
    { code: 'id', name: 'Indonesian' },
    { code: 'en', name: 'English' },
  ],
  headline:
    'Go, NestJS and PostgreSQL services for a national university platform serving 800K+ students.',
  email: 'prb.romando@gmail.com',
  // Entries left as null are omitted from `sameAs` and from the links in the UI.
  social: {
    github: 'https://github.com/MandoPurba',
    linkedin: 'https://www.linkedin.com/in/romando-purba12',
    medium: hasMedium ? `https://medium.com/@${mediumUsername}` : null,
  },
  /** Set username to 'TODO' or '' to disable the Medium feed. */
  medium: { username: hasMedium ? mediumUsername : null },
  knowsAbout: [
    'Go',
    'TypeScript',
    'NestJS',
    'PostgreSQL',
    'Redis',
    'Distributed Systems',
    'Job Queues',
  ],
  worksFor: {
    name: 'Universitas Terbuka',
    url: 'https://www.ut.ac.id',
    department: 'Directorate of Digital Technology (DTD)',
  },
  /**
   * Portrait for JSON-LD `Person.image`, as an absolute path in /public (e.g. '/romando.jpg').
   * null falls back to the hero's second photo (`src/assets/hero/back.*`), optimised at build time.
   */
  image: null as string | null,
  /** Bump when site content changes (no git history to read from). Shown as "Last updated". */
  updatedAt: '2026-12-01',
  /** 1200×630, same look as the hero. */
  defaultOgImage: '/og-default.png',
  // Mirrors --background in global.css; <meta name="theme-color"> can't read CSS variables.
  themeColor: 'oklch(0.982 0.022 89.8)',
  locale: 'en',
  alternateLocale: 'id',
} as const;

export type Site = typeof site;

export const socialLinks = [
  { label: 'GitHub', url: site.social.github },
  { label: 'LinkedIn', url: site.social.linkedin },
  { label: 'Medium', url: site.social.medium },
] as const;
