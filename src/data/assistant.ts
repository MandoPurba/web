import { site } from '@/config/site';

const first = site.name.split(' ')[0];

/**
 * Clues: hover anything for a while and the assistant locks onto it and says what it is.
 * An element's own `data-hint` wins; these cover the rest, picked from the link or button.
 */
export const hints = {
  section: (title: string) => `jumps to “${title}”`,
  top: 'back to the top',
  home: 'back to the homepage',
  otherPage: (title: string) => `the homepage, at “${title}”`,
  caseStudy: 'the full case study: the why and the how',
  writing: 'everything I wrote, in one place',
  mail: 'my inbox. I reply, promise.',
  rss: 'RSS feed, for robots and nerds',
  llms: 'this site, written for AI assistants',
  external: {
    'github.com': 'my GitHub. the code lives there.',
    'linkedin.com': 'LinkedIn: the formal me',
    'medium.com': 'my Medium. I write things down there.',
  } as Record<string, string>,
  anyExternal: (host: string) => `opens ${host} in a new tab`,
};

/**
 * The site assistant's copy. It is scripted, not an AI: every answer is built from `src/data/*`
 * in `src/data/chat.ts`, in the owner's own words (so answers say "I").
 */
export const assistantCopy = {
  /** Its call sign, shown in the console header and before each answer. */
  name: 'RP-01',
  role: 'site assistant',
  status: 'online',
  note: 'answers come from this site, not an AI',
  /** With the fine-tuned model on (`PUBLIC_ASSISTANT_AI=on`). */
  noteAi: 'a small AI trained on this site · it can be wrong, check the sources',
  open: `Open the site assistant: ask about ${first}`,
  close: 'Close the assistant',
  greeting: `Online. I'm RP-01, this site's assistant. My answers are ${first}'s own words from this site, so they say "I". Ask about work, stack, side projects, or how to get in touch.`,
  greetingAi: `Online. I'm RP-01, a small AI trained only on this site. I answer in ${first}'s own words, so I say "I". I can get things wrong: check the sources, or email ${first}.`,
  fallback: `No match in this site's data. Try one of the suggestions, or email ${first} directly.`,
  thinking: 'scanning site data',
  sources: 'Sources',
  you: 'You',
  suggestions: 'Try asking',
  placeholder: 'Ask anything about my work…',
  send: 'Send',
  /** What the launcher says about itself on hover. */
  hint: `click: ask anything about ${first}'s work.`,
  /** Clue callout label, per kind of thing it locked onto. */
  kinds: {
    button: 'button',
    section: 'section',
    page: 'page',
    external: 'external link',
    email: 'email',
    element: 'element',
  },
};
