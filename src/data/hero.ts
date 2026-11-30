import { site } from '@/config/site';

export const hero = {
  /** Headline lines; `mark` is drawn as a highlighted block. */
  lines: [
    { text: 'I make' },
    { text: 'systems', mark: { text: 'boring', tone: 'primary' } },
    { text: '— in a', mark: { text: 'good way.', tone: 'secondary' } },
  ],
  lede: "I like building the parts of software nobody sees: data that stays correct, systems that hold up under load, and code the next person can actually read.",
  primaryCta: { label: 'See what I built →', href: '#work', hint: 'the good stuff: systems I built at work' },
  secondaryCta: { label: 'Say hi', href: '#contact', hint: 'all the ways to reach me. I don’t bite.' },
  /** Handwritten pointer to the primary CTA; the arrow (← beside it, ↑ under it on phones) is in the markup. */
  note: 'start here',
  photo: {
    /** Flip card: two photos, `front.*` and `back.*` in src/assets/hero/ (4:5). */
    sides: [
      { file: 'front', alt: 'icon photo', caption: ['IMG_0001.JPG', '// me, icon'] },
      { file: 'back', alt: 'profile photo', caption: ['IMG_0002.JPG', '// me, photos'] },
    ],
    flip: 'Flip the photo',
    /** What the mascot says when you hover the photo for a while. */
    hint: 'psst. click it: there’s another side of me.',
    sticker: `hi, I'm ${site.name.split(' ')[0]}`,
    tag: `${site.location.timezone} · ${site.location.locality.split(',')[0]}`,
  },
  facts: [
    { label: 'I write', value: 'Go, TypeScript (NestJS), SQL. Rust after hours.' },
    { label: 'I live', value: `${site.location.locality}, ${site.location.countryName}` },
    { label: 'Day job', value: 'Backend dev since Nov 2022', aside: `@ ${site.worksFor.name}` },
  ],
  /** Scrolling strip under the hero: languages, frameworks, data, infra, then concepts. Only what the site or the owner facts back up. */
  marquee: ['Go', 'Rust', 'TypeScript', 'NestJS', 'PostgreSQL', 'Redis', 'Docker', 'Linux', 'GitLab CI', 'Job queues', 'Distributed systems'],
  /** The default share image (/og-default.png): the headline above, plus these two lines. */
  og: {
    label: 'Software engineer',
    role: `Backend @ ${site.worksFor.name} · ${site.stack.join(' · ')}`,
  },
} as const;
