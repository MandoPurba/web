import { site, socialLinks } from '@/config/site';
import { experience } from '@/data/experience';
import { skills } from '@/data/skills';
import { now } from '@/data/now';
import { principles } from '@/data/principles';
import { sideProjects } from '@/data/side-projects';
import { education, credentials } from '@/data/education';
import { tldr } from '@/lib/llms';
import type { ChatTopic, ChatLink } from '@/lib/chat';
import type { Project } from '@/lib/projects';

/** Drops the backticks of `code` spans: chat messages are plain text. */
const plain = (text: string) => text.replace(/`/g, '');
const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

const social = (label: string): ChatLink[] => {
  const url = socialLinks.find((link) => link.label === label)?.url;
  return url ? [{ label, href: url }] : [];
};
const email: ChatLink = { label: site.email, href: `mailto:${site.email}` };

/** Words that lead to each case study, by slug. Projects not listed here match on their title. */
const projectKeywords: Record<string, string[]> = {
  'exam-seat-booking': ['seat', 'booking', 'exam', 'registration', 'double booking', 'skip locked', 'concurrency', 'lock', 'kursi', 'ujian', 'registrasi'],
  'graduation-screening-worker': ['graduation', 'screening', 'worker', 'queue', 'lease', 'retry', 'backoff', 'wisuda', 'kelulusan', 'yudisium'],
};

/** Every topic the chat can answer, in priority order (ties go to the earlier one). */
export function chatTopics(projects: Project[]): ChatTopic[] {
  const job = experience[0]!;
  const studying = education.find((e) => e.expected);
  const before = education.filter((e) => !e.expected);
  const caseStudies = projects.map((project) => ({ label: project.data.title, href: `/work/${project.id}` }));

  return [
    {
      id: 'hello',
      label: 'Greeting',
      keywords: ['hi', 'hello', 'hey', 'halo', 'hai', 'pagi', 'siang', 'malam'],
      answer: 'Hi. Ask about my work, my stack, side projects, or how to reach me.',
    },
    {
      id: 'about',
      label: 'Intro',
      question: 'Who are you?',
      keywords: ['who', 'yourself', 'about you', 'introduce', 'intro', 'siapa', 'tentang kamu', 'tentang anda', 'kenalan'],
      answer: `${tldr} By day I'm a ${site.jobTitle} at the ${site.worksFor.department}, ${site.worksFor.name}.`,
      links: [{ label: 'Experience', href: '/#experience' }],
    },
    {
      id: 'job',
      label: 'Current job',
      question: 'Where do you work?',
      keywords: ['work', 'job', 'company', 'employer', 'office', 'career', 'experience', 'kerja', 'kantor', 'pengalaman', 'universitas', 'terbuka', 'dtd'],
      answer: `${site.jobTitle} at the ${site.worksFor.department}, ${site.worksFor.name}, ${job.period.label.replace('→', 'to')}. ${job.summary} The platform serves 800K+ students.`,
      links: [{ label: 'Experience', href: '/#experience' }],
    },
    ...projects.map((project) => {
      const { data } = project;
      const words = projectKeywords[project.id] ?? data.title.toLowerCase().split(/\W+/).filter((w) => w.length >= 4);
      const body = data.teaser ? `${sentence(data.teaser.headline)} ${plain(data.teaser.body)}` : data.summary;
      return {
        id: project.id,
        label: `Case study: ${data.title}`,
        question: data.teaser ? `Tell me about ${data.teaser.label.toLowerCase()}` : undefined,
        keywords: words,
        answer: data.scale ? `${body} Scale: ${sentence(data.scale)}` : body,
        links: [{ label: 'Read the case study', href: `/work/${project.id}` }],
      } satisfies ChatTopic;
    }),
    {
      id: 'side',
      label: 'Side projects',
      question: 'Any side projects?',
      keywords: ['side', 'side project', 'hobby', 'personal', 'experiment', 'rust', 'actix', 'listen', 'notify', 'sampingan', 'iseng'],
      answer: sideProjects.map((p) => `${p.title} ${plain(p.body)}`).join(' '),
      links: [{ label: 'Side projects', href: '/#side' }],
    },
    {
      id: 'built',
      label: 'What I built at work',
      question: 'What have you built?',
      keywords: ['built', 'build', 'project', 'case study', 'portfolio', 'system', 'myut', 'laravel', 'migration', 'proyek', 'projek', 'bikin', 'buat'],
      answer: job.lessons.map((lesson) => plain(lesson.body)).join(' '),
      links: [...caseStudies, { label: 'Side projects', href: '/#side' }],
    },
    {
      id: 'stack',
      label: 'Stack and skills',
      question: 'What’s your stack?',
      keywords: ['stack', 'skill', 'tech', 'tool', 'toolbox', 'programming', 'golang', 'go', 'typescript', 'nestjs', 'postgres', 'redis', 'docker', 'keahlian', 'teknologi'],
      answer: `Mostly ${site.stack.join(', ')}. ${skills.map((group) => `${group.category}: ${group.items.join(', ')}.`).join(' ')}`,
      links: [{ label: 'Toolbox', href: '/#skills' }],
    },
    {
      id: 'how',
      label: 'How I work (principles)',
      question: 'How do you work?',
      keywords: ['how you work', 'how do you work', 'principle', 'approach', 'philosophy', 'opinion', 'logs', 'idempotent', 'cara kerja', 'prinsip'],
      answer: principles.map((p) => `${p.title} ${plain(p.body)}`).join(' '),
      links: [{ label: 'How I work', href: '/#how' }],
    },
    {
      id: 'now',
      label: 'Now',
      question: 'What are you up to now?',
      keywords: ['now', 'currently', 'learning', 'reading', 'lately', 'sekarang', 'belajar', 'lagi'],
      answer: `As of ${now.updated.label}. ${now.items.map((item) => `${item.label}: ${item.body}`).join(' ')}`,
      links: [{ label: 'Now', href: '/#now' }],
    },
    {
      id: 'education',
      label: 'Education and certification',
      keywords: ['education', 'study', 'degree', 'university', 'college', 'school', 'certification', 'certified', 'certificate', 'azure', 'kuliah', 'pendidikan', 'sekolah', 'sertifikat'],
      answer: [
        studying && `I'm studying ${studying.program} at ${studying.institution} (${studying.period}, expected).`,
        ...before.map((e) => `Before that: ${e.program} at ${e.institution} (${e.period}).`),
        credentials.length > 0 && `Certification: ${credentials.map((c) => c.name).join(', ')}.`,
      ]
        .filter(Boolean)
        .join(' '),
    },
    {
      id: 'location',
      label: 'Location',
      keywords: ['where', 'location', 'live', 'based', 'timezone', 'city', 'indonesia', 'tinggal', 'lokasi', 'domisili', 'mana'],
      answer: `${site.location.locality}, ${site.location.countryName} (${site.location.timezone}).`,
    },
    {
      id: 'languages',
      label: 'Languages I speak',
      keywords: ['speak', 'spoken', 'english', 'indonesian', 'inggris'],
      answer: `I speak ${site.languages.map((l) => l.name).join(' and ')}.`,
    },
    {
      id: 'writing',
      label: 'Writing',
      keywords: ['writing', 'write', 'blog', 'article', 'medium', 'tulisan', 'artikel'],
      answer: 'I write things down on Medium so I don’t forget them. Every post is listed on the Writing page.',
      links: [{ label: 'Writing', href: '/writing' }, ...social('Medium')],
    },
    {
      id: 'contact',
      label: 'Contact',
      question: 'How can I reach you?',
      keywords: ['contact', 'reach', 'email', 'mail', 'hire', 'hiring', 'talk', 'linkedin', 'github', 'message', 'kontak', 'hubungi', 'rekrut'],
      answer: `Write to me at ${site.email}: roles, questions, or a second opinion on your schema. I'm also on GitHub and LinkedIn.`,
      links: [email, ...social('GitHub'), ...social('LinkedIn')],
    },
  ];
}

/** The fallback offers the email address alongside the suggestions. */
export const fallbackLinks: ChatLink[] = [email];

/**
 * The small fine-tuned model's system prompt: rules plus every fact it may state, built from the
 * same topics as the scripted chat. Training (`training/`) and the live function both read it from
 * `/assistant/facts.json`, so the model always sees exactly what it was trained with.
 */
export function systemPrompt(topics: ChatTopic[]): string {
  const facts = topics
    .filter((topic) => topic.id !== 'hello')
    .map((topic) => `- ${topic.label}: ${topic.answer}${topic.links?.length ? ` (links: ${topic.links.map((l) => l.href).join(', ')})` : ''}`)
    .join('\n');
  return [
    `You are RP-01, the assistant on ${site.name}'s portfolio site. Recruiters ask you about ${site.name}.`,
    `Answer in first person, as ${site.name.split(' ')[0]} ("I"), using ONLY the facts below.`,
    'Reply in the language of the question (English or Indonesian). Keep it short and factual.',
    `If the facts do not cover the question (salary, age, availability, opinions, anything else), say it is not on the site and suggest emailing ${site.email}. Never guess numbers, dates, names or companies.`,
    `If the question is not about ${site.name.split(' ')[0]}, politely say you only answer questions about ${site.name.split(' ')[0]}.`,
    '',
    'FACTS:',
    facts,
  ].join('\n');
}
