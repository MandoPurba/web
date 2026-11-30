import type { APIRoute } from 'astro';
import { chatTopics, systemPrompt } from '@/data/chat';
import { getProjects } from '@/lib/projects';

/**
 * Everything the site assistant knows, in one file: the fine-tuned model's system prompt (rules +
 * facts) and the scripted topics. Read by `training/` to build the dataset and by `/api/assistant`
 * at runtime (not built yet on Cloudflare; see training/README.md).
 */
export const GET: APIRoute = async () => {
  const topics = chatTopics(await getProjects());
  return new Response(JSON.stringify({ system: systemPrompt(topics), topics }, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
