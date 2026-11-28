import {
  Color,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  SRGBColorSpace,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  WebGLRenderer,
} from 'three';

/**
 * The assistant's orb: a noise-displaced sphere with an iridescent gradient and a fresnel rim,
 * circled by a thin orbit ring. Its mood follows `data-state` on the assistant root.
 * Colors come from the `--assistant-*` tokens; one WebGL context, optionally mirrored into a
 * 2D canvas (the console header) so the site never runs two.
 */

type State = 'idle' | 'scan' | 'thinking' | 'speaking';

interface Mood {
  /** Noise speed, displacement, noise frequency, rim brightness, ring opacity, ring spin (rad/s). */
  speed: number;
  amp: number;
  freq: number;
  glow: number;
  ring: number;
  spin: number;
}

const MOODS: Record<State, Mood> = {
  idle: { speed: 0.35, amp: 0.1, freq: 1.4, glow: 0.9, ring: 0.35, spin: 0.3 },
  scan: { speed: 0.8, amp: 0.15, freq: 1.8, glow: 1.25, ring: 0.8, spin: 1 },
  thinking: { speed: 1.7, amp: 0.22, freq: 2.4, glow: 1.6, ring: 1, spin: 2.6 },
  speaking: { speed: 1, amp: 0.16, freq: 1.8, glow: 1.4, ring: 0.7, spin: 0.9 },
};
/** How fast it eases into a new mood, how far it leans toward the cursor (rad), and its hover zoom. */
const EASE = 4;
const LEAN = 0.5;
const HOVER_SCALE = 1.1;

const NOISE = /* glsl */ `
  // 3D simplex noise (Ashima Arts, MIT).
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
`;

const VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform float uFreq;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  varying float vNoise;
  ${NOISE}
  void main() {
    float n = snoise(normal * uFreq + vec3(uTime * 0.6, uTime * 0.4, uTime * 0.5));
    vec3 displaced = position + normal * n * uAmp;
    vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
    vNoise = n;
    vPos = position;
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform vec3 uC;
  uniform vec3 uRim;
  uniform float uTime;
  uniform float uGlow;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vPos;
  varying float vNoise;
  void main() {
    float fresnel = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.5);
    // Bands of color drifting over the surface, pushed around by the noise.
    float band = 0.5 + 0.5 * sin(vNoise * 4.0 + uTime * 1.3 + vPos.y * 2.5);
    vec3 color = mix(uA, uB, band);
    color = mix(color, uC, smoothstep(0.3, 1.0, vNoise * 0.8 + vPos.x * 0.4 + 0.3));
    // Lit from inside: a soft core plus a bright rim.
    color += uA * (1.0 - fresnel) * 0.15 * uGlow;
    color += uRim * fresnel * uGlow;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Resolves a CSS color (OKLCH included) to a THREE.Color through a 1×1 canvas. */
function tokenColor(name: string): Color {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!ctx || !value) return new Color();
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
  return new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Where `data-state` lives. */
  root: HTMLElement;
  /** Leans and zooms in while this is hovered. */
  hoverTarget: HTMLElement;
  /** A 2D canvas that copies each frame while `mirrorActive()` (the console header). */
  mirror?: HTMLCanvasElement | null;
  mirrorActive?: () => boolean;
  reduced: boolean;
}

/** Starts the orb. False when it can't draw here (the CSS orb should stay). */
export function startOrb({ canvas, root, hoverTarget, mirror, mirrorActive, reduced }: Options): boolean {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const dpr = Math.min(devicePixelRatio, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.z = 5;

  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: MOODS.idle.amp },
    uFreq: { value: MOODS.idle.freq },
    uGlow: { value: MOODS.idle.glow },
    uA: { value: tokenColor('--assistant-a') },
    uB: { value: tokenColor('--assistant-b') },
    uC: { value: tokenColor('--assistant-c') },
    uRim: { value: tokenColor('--assistant-glow') },
  };
  const orb = new Mesh(new IcosahedronGeometry(0.95, 48), new ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT }));

  // A thin orbit ring with a small moon riding on it.
  const ringMaterial = new MeshBasicMaterial({ color: uniforms.uRim.value, transparent: true, opacity: MOODS.idle.ring });
  const ring = new Group();
  ring.add(new Mesh(new TorusGeometry(1.42, 0.012, 8, 160), ringMaterial));
  const moon = new Mesh(new SphereGeometry(0.06, 16, 16), new MeshBasicMaterial({ color: uniforms.uC.value }));
  moon.position.x = 1.42;
  ring.add(moon);
  ring.rotation.set(1.15, 0.35, 0);
  const tilt = new Group();
  tilt.add(orb, ring);
  scene.add(tilt);

  const mood: Mood = { ...MOODS.idle };
  const lean = { x: 0, y: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      const box = canvas.getBoundingClientRect();
      lean.y = Math.max(-1, Math.min(1, (e.clientX - (box.left + box.width / 2)) / (innerWidth / 2))) * LEAN;
      lean.x = Math.max(-1, Math.min(1, (e.clientY - (box.top + box.height / 2)) / (innerHeight / 2))) * LEAN;
    },
    { passive: true },
  );

  const mirrorCtx = mirror?.getContext('2d') ?? null;
  const draw = () => {
    renderer.render(scene, camera);
    if (mirrorCtx && mirror && mirrorActive?.()) {
      // Sized here: it sits in the console, which has no size while hidden.
      const w = Math.round(mirror.clientWidth * dpr);
      if (mirror.width !== w) mirror.width = mirror.height = w;
      mirrorCtx.clearRect(0, 0, mirror.width, mirror.height);
      mirrorCtx.drawImage(canvas, 0, 0, mirror.width, mirror.height);
    }
  };
  const stateOf = () => MOODS[(root.dataset.state as State) ?? 'idle'] ?? MOODS.idle;

  // A shader that doesn't compile on this GPU draws nothing: report it so the CSS orb stays.
  let failed = false;
  renderer.debug.onShaderError = (gl, program, vertex, fragment) => {
    failed = true;
    console.error('Assistant orb: shader failed', gl.getProgramInfoLog(program), gl.getShaderInfoLog(vertex), gl.getShaderInfoLog(fragment));
  };
  renderer.compile(scene, camera);
  if (failed) {
    renderer.dispose();
    return false;
  }

  if (reduced) {
    // One still frame, redrawn only when the mood changes.
    const still = () => {
      Object.assign(mood, stateOf());
      uniforms.uAmp.value = mood.amp;
      uniforms.uFreq.value = mood.freq;
      uniforms.uGlow.value = mood.glow;
      ringMaterial.opacity = mood.ring;
      draw();
    };
    new MutationObserver(still).observe(root, { attributes: true, attributeFilter: ['data-state'] });
    still();
    return true;
  }

  let frame = 0;
  let last = performance.now();
  let time = Math.random() * 100;
  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const k = 1 - Math.exp(-dt * EASE);
    const target = stateOf();
    for (const key of Object.keys(mood) as (keyof Mood)[]) mood[key] += (target[key] - mood[key]) * k;

    time += dt * mood.speed;
    // Speaking: the surface pulses like a voice.
    const voice = root.dataset.state === 'speaking' ? Math.abs(Math.sin(now / 90) * Math.sin(now / 157)) * 0.12 : 0;
    uniforms.uTime.value = time;
    uniforms.uAmp.value = mood.amp + voice;
    uniforms.uFreq.value = mood.freq;
    uniforms.uGlow.value = mood.glow + voice * 2;
    ringMaterial.opacity = mood.ring;

    const hovered = hoverTarget.matches(':hover');
    tilt.rotation.x += (lean.x - tilt.rotation.x) * k;
    tilt.rotation.y += (lean.y - tilt.rotation.y) * k;
    const scale = tilt.scale.x + ((hovered ? HOVER_SCALE : 1) - tilt.scale.x) * k * 2;
    tilt.scale.setScalar(scale);
    orb.rotation.y += dt * 0.15;
    ring.rotation.z += dt * mood.spin;
    draw();
  };
  const start = () => {
    cancelAnimationFrame(frame);
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  // No frames for a hidden tab.
  document.addEventListener('visibilitychange', () => (document.hidden ? cancelAnimationFrame(frame) : start()));
  start();
  return true;
}
