import { readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { site } from '@/config/site';
import { hero } from '@/data/hero';
import { OG_SIZE, el, toPng, type Style } from './card';
import { palette } from './tokens';

/**
 * The default share image (/og-default.png), drawn from the hero's own data so it can't fall
 * behind the page: label, the highlighted headline, name and role on the left; the hero's second
 * photo (the real one; the page opens on the first) as a tilted print with its sticker and tag on the right.
 */

// satori sizes the content box: padding and border go outside width/height (see card.ts).
const MARGIN = 28;
const BORDER = 7;
const SHADOW = 12;
const PAD = { top: 40, right: 64, bottom: 40, left: 56 };
const CARD = {
  width: OG_SIZE.width - MARGIN * 2 - BORDER * 2 - PAD.left - PAD.right,
  height: OG_SIZE.height - MARGIN * 2 - BORDER * 2 - PAD.top - PAD.bottom,
};
const ink = palette.foreground;

/** Mono label, upper-cased like the site's labels unless `asIs` (the photo's caption and tag keep their case). */
const mono = (text: string, style: Style = {}, asIs = false) =>
  el('div', { display: 'flex', fontFamily: 'JetBrains Mono', fontSize: 18, letterSpacing: 2, color: ink, ...style }, asIs ? text : text.toUpperCase());

const marks = {
  primary: { background: palette.primary, color: palette.primaryForeground },
  secondary: { background: palette.secondary, color: palette.secondaryForeground },
} as const;

/** The hero's second photo (src/assets/hero/back.*) as a data URL, or null when there is none yet. */
function backPhoto(): string | null {
  const dir = join(process.cwd(), 'src/assets/hero');
  const file = readdirSync(dir).find((name) => /^back\.(jpe?g|png|webp)$/i.test(name));
  if (!file) return null;
  const type = { '.png': 'image/png', '.webp': 'image/webp' }[extname(file).toLowerCase()] ?? 'image/jpeg';
  return `data:${type};base64,${readFileSync(join(dir, file)).toString('base64')}`;
}

function headline() {
  return el(
    'div',
    { display: 'flex', flexDirection: 'column', fontSize: 82, fontWeight: 700, lineHeight: 1.04, letterSpacing: -3, color: ink },
    hero.lines.map((line) =>
      el('div', { display: 'flex', alignItems: 'center' }, [
        line.text,
        ...('mark' in line && line.mark
          ? [
              el(
                'div',
                { display: 'flex', marginLeft: 20, padding: '0 10px', border: `5px solid ${palette.border}`, lineHeight: 0.98, ...marks[line.mark.tone] },
                line.mark.text,
              ),
            ]
          : []),
      ]),
    ),
  );
}

function photo() {
  const src = backPhoto();
  const [file = '', note = ''] = hero.photo.sides[1]?.caption ?? [];
  return el('div', { display: 'flex', position: 'relative', width: 290, transform: 'rotate(3deg)' }, [
    el(
      'div',
      {
        display: 'flex',
        flexDirection: 'column',
        width: 290,
        background: palette.card,
        border: `5px solid ${palette.border}`,
        boxShadow: `10px 10px 0 0 ${palette.border}`,
      },
      [
        src
          ? { type: 'img', props: { src, width: 280, height: 310, style: { objectFit: 'cover', borderBottom: `4px solid ${palette.border}` } } }
          : el('div', { display: 'flex', width: 280, height: 310, background: palette.background, borderBottom: `4px solid ${palette.border}` }),
        el('div', { display: 'flex', justifyContent: 'space-between', padding: '10px 14px' }, [mono(file, { fontSize: 15, letterSpacing: 0 }, true), mono(note, { fontSize: 15, letterSpacing: 0 }, true)]),
      ],
    ),
    el(
      'div',
      {
        display: 'flex',
        position: 'absolute',
        top: -46,
        left: -34,
        padding: '2px 18px 6px',
        background: palette.primary,
        border: `5px solid ${palette.border}`,
        boxShadow: `6px 6px 0 0 ${palette.border}`,
        transform: 'rotate(-8deg)',
        fontFamily: 'Caveat',
        fontSize: 40,
        color: palette.primaryForeground,
      },
      hero.photo.sticker,
    ),
    el(
      'div',
      {
        display: 'flex',
        position: 'absolute',
        bottom: -30,
        right: -36,
        padding: '6px 12px',
        background: palette.accent,
        border: `4px solid ${palette.border}`,
        transform: 'rotate(4deg)',
      },
      [mono(hero.photo.tag, { fontSize: 16, letterSpacing: 0.5, color: palette.accentForeground }, true)],
    ),
  ]);
}

export function renderHomeOg(): Promise<Uint8Array<ArrayBuffer>> {
  return toPng(
    el(
      'div',
      { display: 'flex', width: OG_SIZE.width, height: OG_SIZE.height, padding: MARGIN, background: palette.background, fontFamily: 'Space Grotesk' },
      [
        el(
          'div',
          {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            ...CARD,
            padding: `${PAD.top}px ${PAD.right}px ${PAD.bottom}px ${PAD.left}px`,
            background: palette.background,
            border: `${BORDER}px solid ${palette.border}`,
            boxShadow: `${SHADOW}px ${SHADOW}px 0 0 ${palette.border}`,
          },
          [
            el('div', { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }, [
              el('div', { display: 'flex' }, [
                el('div', { display: 'flex', alignItems: 'center', padding: '8px 14px', background: palette.card, border: `3px solid ${palette.border}` }, [
                  el('div', { display: 'flex', width: 14, height: 14, marginRight: 12, background: palette.accent, border: `2px solid ${palette.border}` }),
                  mono(hero.og.label),
                ]),
              ]),
              headline(),
              el('div', { display: 'flex', flexDirection: 'column' }, [
                el('div', { display: 'flex', alignItems: 'center', fontSize: 34, fontWeight: 700, letterSpacing: -1, color: ink, marginBottom: 12 }, [
                  el('div', { display: 'flex', width: 22, height: 22, marginRight: 14, background: ink }),
                  site.name,
                ]),
                mono(hero.og.role),
              ]),
            ]),
            photo(),
          ],
        ),
      ],
    ),
  );
}
