import type { APIRoute, GetStaticPaths } from 'astro';
import { color } from '@/lib/og/tokens';

/**
 * The site's cursors (`--cursor-*` in global.css), neo-brutalist shapes with a hard shadow, drawn at
 * build time because a cursor image can't read CSS variables. An arrow by default; on anything
 * clickable, a pointing hand in the accent green (blue would vanish on the blue buttons). Hotspots (set in global.css): arrow tip 3 3,
 * fingertip 11 2.
 */
const cursors = {
  default: { shape: 'M3 3V24L8.5 19L12.5 28L16.5 26.3L12.6 17.5H20Z', fill: color('primary') },
  pointer: {
    shape: 'M9 3L10 2H12L13 3V11H14L15 10H16L17 11V12H18L19 11H20L21 12V13H22L23 14V22L21 26V28H10V26L5 20L4 18L5 16H6L9 18Z',
    // The folded fingers.
    detail: 'M13 11V15M17 12V15M21 13V15',
    fill: color('accent'),
  },
} as const;

export const getStaticPaths = (() => Object.keys(cursors).map((name) => ({ params: { name } }))) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const cursor: { shape: string; detail?: string; fill: string } = cursors[params.name as keyof typeof cursors];
  const ink = color('border');
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">',
    `<path d="${cursor.shape}" transform="translate(3 3)" fill="${ink}"/>`,
    `<path d="${cursor.shape}" fill="${cursor.fill}" stroke="${ink}" stroke-width="2"/>`,
    cursor.detail ? `<path d="${cursor.detail}" fill="none" stroke="${ink}" stroke-width="1.5"/>` : '',
    '</svg>',
  ].join('');
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
};
