import type { APIRoute } from 'astro';
import { renderHomeOg } from '@/lib/og/home';

/** The default share image for every page without its own, rendered at build time from the hero. */
export const GET: APIRoute = async () => new Response(await renderHomeOg(), { headers: { 'Content-Type': 'image/png' } });
