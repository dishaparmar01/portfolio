import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ID_CARD_QUOTE } from './identityCardDefaults';
import SynchronizedImage from './SynchronizedImage';
import './IdentityCard.css';

/* ==========================================================================
   IdentityCard
   --------------------------------------------------------------------------
   Hanging, flippable, draggable ID badge. No dependencies besides React.
   Click the card to flip it; drag to swing it. There is no flip button.

   Usage (parent must be position: relative and as large as the hero):

     <section className="hero" style={{ position: 'relative' }}>
       <IdentityCard
         name={profile.name}
         role={profile.role}
         eyebrow={profile.university}      // organisation line
         image={profile.photo_url}
         details={['Bhopal, India', 'name@email.com']}
         quote={profile.quote}             // saved via Admin -> Profile
         quoteAuthor={profile.quote_author}
         tagline={profile.quote_tagline}
         reducedMotion={reducedMotion}     // optional; OS setting is also honoured
       />
     </section>

   Optional: accent (CSS colour), align ('right' | 'left' | 'center' | 0..1),
   className, style.
   ========================================================================== */

/* ---------- Design constants (em units, 1em = cardWidth / 23.2) ---------- */
const EM_W = 23.2;
const EM_H = 36.7;
const EM_SLOT = 1.7;                     // slot centre, from card top
const EM_LOOP = 2.9;                     // slot centre, from swivel
const EM_SWIVEL = 2.4;                   // swivel, from ribbon end
const EM_CARD_TOP = EM_LOOP - EM_SLOT;   // card top, from swivel
const EM_BELOW_P = EM_SWIVEL + EM_CARD_TOP + EM_H; // ribbon end -> card bottom
const ANCHOR_Y = -10;                    // ribbon starts just above hero top

/* ---------- Physics tuning ---------- */
const GRAVITY = 3000;     // px/s^2
const AIR = 2.2;          // linear damping, 1/s
const FOLLOW_K = 380;     // spring that pulls the badge to the pointer
const FOLLOW_C = 33;
const ANG_K = 30;         // card rotation spring
const ANG_C = 2.4;
const ANG_MAX = 0.55;     // rad
const MAX_SPEED = 2200;   // px/s
const FIXED_DT = 1 / 120;
const STRETCH = 2.1;      // how far the lanyard can be pulled, x its length
const PULL_K = 450;       // elastic pull-back while dragging
const PULL_C = 28;
const SNAP_K = 700;       // elastic pull-back after release
const SNAP_C = 31;

const FALLBACK_QUOTE = 'The best way to predict the future is to invent it.';
const DEFAULT_QUOTE_TEXT =
  (typeof DEFAULT_ID_CARD_QUOTE === 'string' && DEFAULT_ID_CARD_QUOTE.trim()) ||
  (DEFAULT_ID_CARD_QUOTE && pickText(DEFAULT_ID_CARD_QUOTE.text)) ||
  FALLBACK_QUOTE;

function pickText(v) {
  return typeof v === 'string' && v.trim() ? v.trim() : '';
}

/* ---------- Small helpers ---------- */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const pick = (...vals) => {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
};

const initialsOf = (name) => {
  const parts = name.split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const a = parts[0][0] || '';
  const b = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (a + b).toUpperCase();
};

const quoteSize = (len) => {
  if (len <= 60) return 2.0;
  if (len <= 85) return 1.7;
  if (len <= 115) return 1.45;
  if (len <= 155) return 1.25;
  if (len <= 200) return 1.1;
  return 1.0;
};

/* Decorative barcode, deterministic from a seed string */
const makeBars = (seed) => {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let r = h >>> 0;
  const bars = [];
  let x = 0;
  while (x < 94) {
    r = (Math.imul(r, 1664525) + 1013904223) >>> 0;
    const w = 1 + ((r >>> 28) % 3);
    const gap = 1 + ((r >>> 24) & 1);
    bars.push({ x, w });
    x += w + gap;
  }
  return bars;
};

/* ---------- Layout: sizes, anchor, bounds ---------- */
function computeLayout(W, H, align, inset = 0) {
  let w = Math.min(clamp(W * 0.5, 170, 232), W - 24);
  const margin = 14;
  const Hh = Math.max(120, H - inset);   // height below any fixed header
  let u = w / EM_W;
  let r = clamp(Hh * 0.26, 70, 190);

  // Shorten the ribbon first, then shrink the card, so everything fits.
  r = Math.max(56, Math.min(r, Hh - margin - EM_BELOW_P * u - ANCHOR_Y));
  if (ANCHOR_Y + r + EM_BELOW_P * u + margin > Hh) {
    u = (Hh - margin - (ANCHOR_Y + r)) / EM_BELOW_P;
    w = Math.max(130, u * EM_W);
    u = w / EM_W;
  }
  const ribbon = inset + r;   // ribbon starts at the very top, passes behind the header

  const half = (EM_W * u) / 2 + 6;
  const side = clamp(W * 0.16, half + 32, 300);
  let ax = W / 2;
  if (typeof align === 'number') ax = W * clamp(align, 0, 1);
  else if (W >= 900 && align === 'right') ax = W - side;
  else if (W >= 900 && align === 'left') ax = side;
  ax = clamp(ax, half, W - half);

  // Elastic lanyard: the card's weight stretches it slightly at rest.
  const restY = ANCHOR_Y + ribbon + GRAVITY / SNAP_K;
  return {
    W, H, u,
    ax, ay: ANCHOR_Y,
    len: ribbon,
    restX: ax,
    restY,
    cardH: EM_H * u,
    minX: half,
    maxX: W - half,
    minY: Math.max(12 * u, inset + 2),
    maxY: Math.max(restY, H - margin - EM_BELOW_P * u),
  };
}

/* ==========================================================================
   Physics + rendering engine
   Runs outside React state: it writes straight to DOM nodes so dragging and
   swinging never trigger a re-render. The loop sleeps when the card is still.
   ========================================================================== */
function createEngine() {
  const s = {
    x: 0, y: 0, vx: 0, vy: 0,   // ribbon end (top of the clip)
    th: 0, om: 0,               // card angle / angular velocity (rad)
    dragging: false,
    bx: 0, by: 0, tx: 0, ty: 0, // drag origin / target
    raf: 0, last: null, acc: 0,
  };
  let L = null;
  let els = null;
  let reduced = false;
  let align = 'right';
  let size = null;

  const placeRest = () => {
    s.x = L.restX; s.y = L.restY;
    s.vx = 0; s.vy = 0; s.th = 0; s.om = 0;
  };

  const settledNow = () =>
    !s.dragging &&
    Math.abs(s.x - L.restX) < 0.6 &&
    Math.abs(s.y - L.restY) < 0.6 &&
    Math.hypot(s.vx, s.vy) < 8 + GRAVITY * FIXED_DT &&   // gravity chatters v by g*dt at rest
   
    Math.abs(s.th) < 0.006 &&
    Math.abs(s.om) < 0.08;

  /* --- draw the current state --- */
  const render = () => {
    if (!els || !L) return;
    const { x, y, vx, th } = s;
    const { ax, ay, u } = L;

    // Ribbon centre line: a quadratic that sags when the ribbon is slack.
    const d = Math.max(1, Math.hypot(x - ax, y - ay));
    const slack = Math.max(0, L.len - d);
    const sag = Math.sqrt((3 * d * slack) / 8);
    const qx = (ax + x) / 2 + clamp(-vx * 0.012, -14, 14);
    const qy = (ay + y) / 2 + 2 * sag;

    // Ribbon outline
    const N = 18;
    const hw = u * 1.05;
    const left = [];
    const right = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const mt = 1 - t;
      const bx = mt * mt * ax + 2 * mt * t * qx + t * t * x;
      const by = mt * mt * ay + 2 * mt * t * qy + t * t * y;
      const dx = 2 * mt * (qx - ax) + 2 * t * (x - qx);
      const dy = 2 * mt * (qy - ay) + 2 * t * (y - qy);
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      left.push(`${(bx + nx * hw).toFixed(1)} ${(by + ny * hw).toFixed(1)}`);
      right.push(`${(bx - nx * hw).toFixed(1)} ${(by - ny * hw).toFixed(1)}`);
    }
    const outline = `M${left.join('L')}L${right.reverse().join('L')}Z`;
    els.ribbon.setAttribute('d', outline);
    els.weave.setAttribute('d', outline);
    els.sheen.setAttribute(
      'd',
      `M${ax} ${ay}Q${qx.toFixed(1)} ${qy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`
    );

    // Crimp follows the ribbon's end direction
    const ang = Math.atan2(x - qx, y - qy);
    els.joint.style.transform =
      `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(-ang * 57.2958).toFixed(2)}deg)`;

    // Card hangs from the swivel and rotates about it
    const sx = x + Math.sin(ang) * EM_SWIVEL * u;
    const sy = y + Math.cos(ang) * EM_SWIVEL * u;
    els.swing.style.transform =
      `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) rotate(${(th * 57.2958).toFixed(2)}deg)`;

    // Slight 3D lean and a moving highlight
    const lean = clamp(vx * 0.0035, -9, 9);
    els.tilt.style.transform = `rotateY(${lean.toFixed(2)}deg)`;
    els.tilt.style.setProperty('--idc-gx', `${(50 + th * 57.2958 * 2.2 + lean * 3).toFixed(1)}%`);
  };

  /* --- one fixed physics step --- */
  const step = (dt) => {
    const pvx = s.vx;

    if (s.dragging) {
      s.vx += (FOLLOW_K * (s.tx - s.x) - FOLLOW_C * s.vx) * dt;
      s.vy += (FOLLOW_K * (s.ty - s.y) - FOLLOW_C * s.vy) * dt;
    } else {
      s.vy += GRAVITY * dt;
      const damp = Math.max(0, 1 - AIR * dt);
      s.vx *= damp;
      s.vy *= damp;
    }

    const sp = Math.hypot(s.vx, s.vy);
    if (sp > MAX_SPEED) {
      s.vx *= MAX_SPEED / sp;
      s.vy *= MAX_SPEED / sp;
    }

    s.x += s.vx * dt;
    s.y += s.vy * dt;

    // The lanyard hangs at its natural length but stretches like elastic when
    // pulled, then springs back after release.
    const dx = s.x - L.ax;
    const dy = s.y - L.ay;
    const dist = Math.hypot(dx, dy);
    if (dist > L.len) {
      const nx = dx / dist;
      const ny = dy / dist;
      const over = dist - L.len;
      const vn = s.vx * nx + s.vy * ny;
      const k = s.dragging ? PULL_K : SNAP_K;
      const c = s.dragging ? PULL_C : SNAP_C;
      const f = -k * over - c * vn;
      s.vx += f * nx * dt;
      s.vy += f * ny * dt;

      const maxD = L.len * STRETCH;
      if (dist > maxD) {
        s.x = L.ax + nx * maxD;
        s.y = L.ay + ny * maxD;
        if (vn > 0) {
          s.vx -= vn * nx;
          s.vy -= vn * ny;
        }
      }
    }

    // Keep the badge inside the hero
    if (s.x < L.minX) { s.x = L.minX; if (s.vx < 0) s.vx *= -0.25; }
    if (s.x > L.maxX) { s.x = L.maxX; if (s.vx > 0) s.vx *= -0.25; }
    if (s.y < L.minY) { s.y = L.minY; if (s.vy < 0) s.vy *= -0.25; }
    if (s.y > L.maxY) { s.y = L.maxY; if (s.vy > 0) s.vy *= -0.25; }

    // Card angle: a damped pendulum driven by the pivot's sideways acceleration.
    const accX = clamp((s.vx - pvx) / dt, -12000, 12000);
    const alpha = -ANG_K * s.th - ANG_C * s.om + (accX / (0.5 * L.cardH)) * 0.8;
    s.om += alpha * dt;
    s.th += s.om * dt;
    if (s.th > ANG_MAX) { s.th = ANG_MAX; if (s.om > 0) s.om = 0; }
    if (s.th < -ANG_MAX) { s.th = -ANG_MAX; if (s.om < 0) s.om = 0; }
  };

  const tick = (t) => {
    if (s.last == null) s.last = t;
    const dt = Math.min((t - s.last) / 1000, 1 / 30);
    s.last = t;
    s.acc += dt;
    while (s.acc >= FIXED_DT) {
      step(FIXED_DT);
      s.acc -= FIXED_DT;
    }
    if (settledNow()) {
      placeRest();
      render();
      s.raf = 0;
      s.last = null;
      s.acc = 0;
      return;
    }
    render();
    s.raf = requestAnimationFrame(tick);
  };

  const kick = () => {
    if (reduced || !L || s.raf) return;
    s.last = null;
    s.raf = requestAnimationFrame(tick);
  };

  const layout = () => {
    if (!els || !size) return;
    const first = !L;
    const wasAtRest = first || settledNow();
    L = computeLayout(size.W, size.H, align, size.inset);
    els.stage.style.fontSize = `${L.u}px`;

    if (first && !reduced) {
      // Gentle one-time hang-in so the badge visibly settles on load.
      const phi = 0.2;
      s.x = L.ax + Math.sin(phi) * L.len;
      s.y = L.ay + Math.cos(phi) * L.len;
      s.vx = 0; s.vy = 0; s.th = 0; s.om = 0;
    } else if (wasAtRest || reduced) {
      placeRest();
    } else {
      s.x = clamp(s.x, L.minX, L.maxX);
      s.y = clamp(s.y, L.minY, L.maxY);
    }
    render();
    kick();
  };

  return {
    attach(e) { els = e; },
    resize(W, H, inset = 0) {
      if (
        size &&
        Math.abs(size.W - W) < 1 &&
        Math.abs(size.H - H) < 1 &&
        Math.abs(size.inset - inset) < 1
      ) return;
      size = { W, H, inset };
      layout();
    },
    setAlign(a) {
      if (a === align) return;
      align = a;
      layout();
    },
    setReduced(r) {
      reduced = r;
      if (r && L) {
        if (s.raf) cancelAnimationFrame(s.raf);
        s.raf = 0;
        s.dragging = false;
        placeRest();
        render();
      } else {
        kick();
      }
    },
    canDrag: () => !reduced && !!L,
    dragStart() {
      if (!this.canDrag()) return false;
      s.dragging = true;
      s.bx = s.x; s.by = s.y;
      s.tx = s.x; s.ty = s.y;
      els.stage.dataset.dragging = 'true';
      kick();
      return true;
    },
    dragTo(dx, dy) {
      if (!s.dragging) return;
      s.tx = clamp(s.bx + dx, L.minX, L.maxX);
      s.ty = clamp(s.by + dy, L.minY, L.maxY);
    },
    dragEnd() {
      s.dragging = false;
      if (els) delete els.stage.dataset.dragging;
      kick();
    },
    nudge(impulse) {
      if (reduced || !L) return;
      s.vx += impulse;
      kick();
    },
    destroy() {
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
    },
  };
}

/* ==========================================================================
   Component
   ========================================================================== */
export default function IdentityCard({
  name,
  role,
  eyebrow,
  image,
  details = [],
  quote,
  quoteAuthor,
  tagline,
  reducedMotion = false,
  align = 'right',
  accent,
  className = '',
  style,
}) {
  /* ---- content (props only; no data fetching in here) ---- */
  const cardName = pick(name);
  const cardRole = pick(role);
  const organization = pick(eyebrow);
  const photo = pick(image);
  const cardDetails = (Array.isArray(details) ? details : [])
    .filter((d) => typeof d === 'string' && d.trim())
    .map((d) => d.trim())
    .slice(0, 3);

  const customQuote = pick(quote);
  const quoteText = customQuote || DEFAULT_QUOTE_TEXT;
  const author = customQuote ? pick(quoteAuthor) : '';
  const cardTagline = pick(tagline);

  const bars = useMemo(() => makeBars(`${cardName}|${organization}`), [cardName, organization]);
  const initials = initialsOf(cardName);
  const [photoState, setPhotoState] = useState({ source: '', failed: false });
  const photoFailed = photoState.source === photo && photoState.failed;

  /* ---- refs ---- */
  const [uid] = useState(() => `idc${Math.random().toString(36).slice(2, 8)}`);
  const engine = useRef(null);
  if (!engine.current) engine.current = createEngine();

  const stageRef = useRef(null);
  const ribbonRef = useRef(null);
  const weaveRef = useRef(null);
  const sheenRef = useRef(null);
  const jointRef = useRef(null);
  const swingRef = useRef(null);
  const tiltRef = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const osReduced = useRef(false);
  const reducedRef = useRef(!!reducedMotion);

  /* ---- flip state ---- */
  const [flipped, setFlipped] = useState(false);
  const [announce, setAnnounce] = useState('');

  const toggle = useCallback(() => {
    setFlipped((f) => {
      const next = !f;
      setAnnounce(next ? 'Showing the back of the card.' : 'Showing the front of the card.');
      return next;
    });
    engine.current.nudge(34);
  }, []);

  /* ---- mount: attach engine, observe size, honour reduced motion ---- */
  useLayoutEffect(() => {
    const e = engine.current;
    const stage = stageRef.current;
    e.attach({
      stage,
      ribbon: ribbonRef.current,
      weave: weaveRef.current,
      sheen: sheenRef.current,
      joint: jointRef.current,
      swing: swingRef.current,
      tilt: tiltRef.current,
    });

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    osReduced.current = mq.matches;
    e.setReduced(osReduced.current || reducedRef.current);
    const onMq = (ev) => {
      osReduced.current = ev.matches;
      e.setReduced(ev.matches || reducedRef.current);
    };
    if (mq.addEventListener) mq.addEventListener('change', onMq);
    else mq.addListener(onMq);

    const measure = () => {
      const r = stage.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        // Optional: height of a fixed header covering the top of the hero,
        // set in CSS as --idc-top-inset. Ribbon still starts at the hero's top edge.
        const inset = parseFloat(getComputedStyle(stage).getPropertyValue('--idc-top-inset')) || 0;
        e.resize(r.width, r.height, inset);
      }
    };
    e.setAlign(align);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);

    return () => {
      ro.disconnect();
      if (mq.removeEventListener) mq.removeEventListener('change', onMq);
      else mq.removeListener(onMq);
      e.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engine.current.setAlign(align);
  }, [align]);

  useEffect(() => {
    reducedRef.current = !!reducedMotion;
    engine.current.setReduced(osReduced.current || !!reducedMotion);
  }, [reducedMotion]);

  /* ---- pointer handling: drag vs click ---- */
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    suppressClick.current = false;
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      threshold: e.pointerType === 'mouse' ? 5 : 9,
    };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* noop */ }
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < d.threshold) return;
      if (!engine.current.dragStart()) return;
      d.moved = true;
    }
    engine.current.dragTo(dx, dy);
  };

  const endPointer = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch (_) { /* noop */ }
    if (d.moved) {
      suppressClick.current = true;   // the click that follows a drag must not flip
      engine.current.dragEnd();
    } else if (e.type === 'pointercancel') {
      suppressClick.current = true;
    }
  };

  const onClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    toggle();
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggle();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      engine.current.nudge(-240);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      engine.current.nudge(240);
    }
  };

  /* ---- accessible name describes whichever side is showing ---- */
  const label = flipped
    ? `Back of identity card. Quote: ${quoteText}${author ? `, ${author}` : ''}${cardTagline ? `. ${cardTagline}` : ''}. Press to show the front.`
    : `Identity card${cardName ? ` for ${cardName}` : ''}${cardRole ? `, ${cardRole}` : ''}${organization ? `, ${organization}` : ''}. Press to show the back.`;

  const mergedStyle = accent ? { '--idc-accent': accent, ...style } : style;
  const showPhoto = photo && !photoFailed;

  return (
    <div
      ref={stageRef}
      className={`idc-stage${className ? ` ${className}` : ''}`}
      style={mergedStyle}
    >
      {/* Lanyard: plain black woven ribbon, redrawn from physics every frame */}
      <svg className="idc-ribbon" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#d9dde0" />
            <stop offset="0.35" stopColor="#8f959a" />
            <stop offset="0.55" stopColor="#f1f3f4" />
            <stop offset="1" stopColor="#6b7075" />
          </linearGradient>
          <linearGradient id={`${uid}-metalH`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#6e7378" />
            <stop offset="0.22" stopColor="#e6e9eb" />
            <stop offset="0.45" stopColor="#a3a9ae" />
            <stop offset="0.66" stopColor="#f3f5f6" />
            <stop offset="0.86" stopColor="#8b9095" />
            <stop offset="1" stopColor="#62676b" />
          </linearGradient>
          <pattern
            id={`${uid}-weave`}
            width="2.4"
            height="2.4"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="1.2" height="2.4" fill="rgba(255,255,255,0.05)" />
            <rect x="1.2" width="1.2" height="2.4" fill="rgba(0,0,0,0.28)" />
          </pattern>
        </defs>
        <path ref={ribbonRef} className="idc-ribbon-body" />
        <path ref={weaveRef} fill={`url(#${uid}-weave)`} />
        <path ref={sheenRef} className="idc-ribbon-sheen" />
      </svg>

      {/* Card + loop, rotating about the swivel */}
      <div ref={swingRef} className="idc-swing">
        <div
          className="idc-hit"
          role="button"
          tabIndex={0}
          aria-label={label}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onClick={onClick}
          onKeyDown={onKeyDown}
          onDragStart={(e) => e.preventDefault()}
        >
          <div ref={tiltRef} className="idc-tilt">
            <div className="idc-card" data-flipped={flipped}>
              {/* ---------------- FRONT ---------------- */}
              <div className="idc-face idc-front" aria-hidden="true">
                <span className="idc-slot" />
                <div className="idc-head">
                  <span className="idc-mark">{(organization[0] || initials[0] || '•').toUpperCase()}</span>
                  <span className="idc-org">{organization}</span>
                </div>

                <div className="idc-photo">
                  {showPhoto ? (
                    <SynchronizedImage
                      src={photo}
                      alt=""
                      draggable={false}
                      onError={() => setPhotoState({ source: photo, failed: true })}
                    />
                  ) : (
                    <span className="idc-initials">{initials}</span>
                  )}
                </div>

                <div className="idc-info">
                  {cardName && <p className="idc-name">{cardName}</p>}
                  {cardRole && <p className="idc-role">{cardRole}</p>}
                  {cardDetails.length > 0 && (
                    <ul className="idc-details">
                      {cardDetails.map((d, i) => <li key={`${d}-${i}`}>{d}</li>)}
                    </ul>
                  )}
                </div>

                <div className="idc-foot">
                  <svg
                    className="idc-barcode"
                    viewBox="0 0 96 20"
                    preserveAspectRatio="none"
                    shapeRendering="crispEdges"
                  >
                    {bars.map((b) => (
                      <rect key={b.x} x={b.x} y="0" width={b.w} height="20" />
                    ))}
                  </svg>
                </div>
                <span className="idc-stripe" />
              </div>

              {/* ---------------- BACK ---------------- */}
              <div className="idc-face idc-back" aria-hidden="true">
                <span className="idc-slot" />
                <div className="idc-mag" />
                <div className="idc-qwrap">
                  <svg className="idc-qmark" viewBox="0 0 46 36">
                    <path d="M0 36V20C0 8 7 1 19 0v7c-6 1-9 5-9 10h9v19H0zm27 0V20C27 8 34 1 46 0v7c-6 1-9 5-9 10h9v19H27z" />
                  </svg>
                  <blockquote
                    className="idc-quote"
                    style={{ fontSize: `${quoteSize(quoteText.length)}em` }}
                  >
                    {quoteText}
                  </blockquote>
                  {author && <p className="idc-author">{author}</p>}
                </div>
                {cardTagline ? <p className="idc-tagline">{cardTagline}</p> : <div style={{ height: '2.4em' }} />}
              </div>
            </div>
          </div>
        </div>

        {/* Metal loop that passes through the card slot */}
        <svg className="idc-loop" viewBox="0 0 30 40" aria-hidden="true" focusable="false">
          <rect
            x="6" y="3" width="18" height="29" rx="9"
            fill="none"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="2.6"
          />
        </svg>
      </div>

      {/* Crimp + swivel ring where the ribbon ends */}
      <div ref={jointRef} className="idc-joint">
        <svg className="idc-joint-art" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
          <circle
            cx="20" cy="28" r="6.2"
            fill="none"
            stroke={`url(#${uid}-metal)`}
            strokeWidth="2.3"
          />
          <rect
            x="7" y="2" width="26" height="21" rx="3.4"
            fill={`url(#${uid}-metalH)`}
            stroke="rgba(0,0,0,0.4)"
            strokeWidth="0.6"
          />
          <rect x="9" y="3.4" width="22" height="1" rx="0.5" fill="rgba(255,255,255,0.55)" />
          <rect x="9" y="12" width="22" height="1" fill="rgba(0,0,0,0.2)" />
          <rect x="9" y="15.2" width="22" height="1" fill="rgba(0,0,0,0.2)" />
          <circle cx="20" cy="19.6" r="1.2" fill="rgba(0,0,0,0.35)" />
        </svg>
      </div>

      <span className="idc-sr" aria-live="polite">{announce}</span>
    </div>
  );
}