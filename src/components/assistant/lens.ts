/**
 * Liquid-glass lens for an element: a refracting bezel and a specular rim, after Chris Feijoo's
 * "Liquid Glass in the Browser" (kube.io). The bezel's surface is a convex squircle; light bends
 * through it by Snell's law (air → glass, n = 1.5), so the page behind the edge is pulled in and
 * bent while the middle stays clear. Both maps are drawn per pixel for the element's real size and
 * corner radius, and redrawn when it resizes.
 *
 *   - Refraction: an SVG filter (feDisplacementMap) used as `backdrop-filter: url()`. Chromium only;
 *     other browsers drop the declaration and keep the clear glass.
 *   - Specular: a transparent PNG with a lit rim (top-left) and a fainter reflection (bottom-right),
 *     shown by the `liquid-glass` ::after through `--liquid-spec`. Every browser.
 */

const SVG = 'http://www.w3.org/2000/svg';
const IOR = 1.5;
/** Light comes from the top-left (screen y points down). */
const LIGHT = { x: -0.5, y: -0.866 };
const SAMPLES = 128;

/** Height of the bezel at t (0 = outer edge, 1 = where the flat middle starts). */
const squircle = (t: number) => Math.pow(1 - Math.pow(1 - t, 4), 1 / 4);

/** How far light is bent across the bezel, 0..1: refraction angle from the surface slope. */
const bend = (() => {
  const out = new Float32Array(SAMPLES);
  const d = 0.001;
  let max = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const t = i / (SAMPLES - 1);
    const slope = (squircle(Math.min(1, t + d)) - squircle(Math.max(0, t - d))) / (Math.min(1, t + d) - Math.max(0, t - d));
    const incidence = Math.atan(slope);
    const refracted = Math.asin(Math.sin(incidence) / IOR);
    out[i] = Math.tan(incidence - refracted);
    max = Math.max(max, out[i]!);
  }
  return out.map((v) => v / max);
})();

/** A CSS color token as 0..255 RGB, through a 1×1 canvas (OKLCH included). */
function tokenRGB(name: string): [number, number, number] {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!ctx || !value) return [255, 255, 255];
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 255, g = 255, b = 255] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function draw(w: number, h: number, radius: number, bezel: number, specular: number, rim: [number, number, number]) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const map = ctx.createImageData(w, h);
  const spec = ctx.createImageData(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(radius, cx, cy);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const px = x + 0.5 - cx;
      const py = y + 0.5 - cy;
      // Signed distance to the rounded rectangle; `depth` = how far inside the edge this pixel is.
      const qx = Math.abs(px) - (cx - r);
      const qy = Math.abs(py) - (cy - r);
      const depth = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r);
      map.data[i] = map.data[i + 1] = map.data[i + 2] = 128;
      map.data[i + 3] = 255;
      if (depth < 0 || depth >= bezel) continue;

      // Outward normal of the nearest edge.
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy) || 1;
        nx = qx / l;
        ny = qy / l;
      } else if (qx > qy) nx = 1;
      else ny = 1;
      nx *= Math.sign(px) || 1;
      ny *= Math.sign(py) || 1;

      const t = depth / bezel;
      const strength = bend[Math.round(t * (SAMPLES - 1))]!;
      // Sample outward: the bezel shows the page just beyond the edge, bent in.
      map.data[i] = 128 + nx * strength * 127;
      map.data[i + 1] = 128 + ny * strength * 127;

      // Specular: strongest where the edge faces the light, a weaker glint on the opposite side.
      const facing = nx * LIGHT.x + ny * LIGHT.y;
      const edge = Math.pow(1 - t, 2.5);
      const glint = (Math.pow(Math.max(0, facing), 2) + 0.35 * Math.pow(Math.max(0, -facing), 2)) * edge;
      spec.data[i] = rim[0];
      spec.data[i + 1] = rim[1];
      spec.data[i + 2] = rim[2];
      spec.data[i + 3] = Math.min(255, glint * specular * 255);
    }
  }
  ctx.putImageData(map, 0, 0);
  const mapURL = canvas.toDataURL();
  ctx.putImageData(spec, 0, 0);
  return { mapURL, specURL: canvas.toDataURL() };
}

interface LensOptions {
  /** Width of the curved edge (px), how far the page is pulled in at the rim (px), specular opacity. */
  bezel: number;
  refraction: number;
  specular: number;
}

/** Turns `el` (a `liquid-glass` element) into a lens; filters go into `host` (a hidden <svg>). */
export function liquidLens(el: HTMLElement, host: SVGSVGElement, id: string, { bezel, refraction, specular }: LensOptions) {
  const filter = document.createElementNS(SVG, 'filter');
  filter.id = id;
  filter.setAttribute('filterUnits', 'userSpaceOnUse');
  filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
  filter.setAttribute('color-interpolation-filters', 'sRGB');
  const image = document.createElementNS(SVG, 'feImage');
  image.setAttribute('preserveAspectRatio', 'none');
  image.setAttribute('result', 'lens');
  const displace = document.createElementNS(SVG, 'feDisplacementMap');
  displace.setAttribute('in', 'SourceGraphic');
  displace.setAttribute('in2', 'lens');
  displace.setAttribute('scale', String(refraction * 2));
  displace.setAttribute('xChannelSelector', 'R');
  displace.setAttribute('yChannelSelector', 'G');
  filter.append(image, displace);
  host.append(filter);
  const rim = tokenRGB('--assistant-rim');

  let size = '';
  const build = () => {
    const w = Math.round(el.offsetWidth);
    const h = Math.round(el.offsetHeight);
    // Hidden (no size) or unchanged: nothing to redraw.
    if (!w || !h || `${w}x${h}` === size) return;
    size = `${w}x${h}`;
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const { mapURL, specURL } = draw(w, h, radius, Math.min(bezel, w / 2, h / 2), specular, rim);
    for (const node of [filter, image]) {
      node.setAttribute('x', '0');
      node.setAttribute('y', '0');
      node.setAttribute('width', String(w));
      node.setAttribute('height', String(h));
    }
    image.setAttribute('href', mapURL);
    el.style.setProperty('--liquid-spec', `url(${specURL})`);
    el.style.setProperty('backdrop-filter', `url(#${id}) saturate(1.4)`);
  };
  let frame = 0;
  new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(build);
  }).observe(el);
  build();
}
