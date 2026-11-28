/** Scripted chat: every answer is written from site data at build time; nothing is generated. */

export interface ChatLink {
  label: string;
  href: string;
}

export interface ChatTopic {
  id: string;
  /** What the fact is about, for the fine-tuned model's fact sheet. */
  label: string;
  /** Shown as a suggestion chip; topics without one are only reached by typing. */
  question?: string;
  /**
   * Lowercase words or phrases. A phrase scores 2, an exact word 1, and a word of 4+ letters
   * that only starts another word ("project" in "projects") 0.5.
   */
  keywords: string[];
  answer: string;
  links?: ChatLink[];
}

const normalize = (text: string) =>
  ` ${text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9+#]+/g, ' ')
    .trim()} `;

/** The topic whose keywords best match the question, or null. Ties go to the earlier topic. */
export function matchTopic(question: string, topics: ChatTopic[]): ChatTopic | null {
  const text = normalize(question);
  const words = text.trim().split(' ');
  let best: ChatTopic | null = null;
  let bestScore = 0;
  for (const topic of topics) {
    let score = 0;
    for (const keyword of topic.keywords) {
      // A phrase may end mid-word too: "side project" matches "side projects".
      if (keyword.includes(' ')) score += text.includes(` ${keyword}`) ? 2 : 0;
      else if (words.includes(keyword)) score += 1;
      else if (keyword.length >= 4 && words.some((word) => word.startsWith(keyword))) score += 0.5;
    }
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}
