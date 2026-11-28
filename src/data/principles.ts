export interface Principle {
  title: string;
  /** May contain `code` spans marked with backticks. */
  body: string;
  note: string;
  tone: 'primary' | 'accent' | 'secondary' | 'card';
}

export const principles: Principle[] = [
  {
    title: 'Use what’s already there.',
    body: 'Before I add a tool, a library or a service, I check whether what we already run can solve it. Usually it can: Postgres alone has carried queues, locks and real-time sync for me.',
    note: '// one less thing to page me',
    tone: 'primary',
  },
  {
    title: 'Fewer moving parts.',
    body: 'Every new service, dependency or layer of abstraction is something to understand, deploy and debug. I add one when the problem demands it, not before.',
    note: '// boring is a feature',
    tone: 'accent',
  },
  {
    title: 'Built for whoever debugs it.',
    body: 'Clear names, readable errors, structured logs with request IDs. Written for the next person who has to understand it, usually future me.',
    note: '// future me says thanks',
    tone: 'secondary',
  },
  {
    title: 'Assume it will fail.',
    body: 'Networks drop, users double-click, jobs retry. I design so that running something twice is safe and failing halfway is recoverable.',
    note: '// run it again. nothing breaks.',
    tone: 'card',
  },
];
