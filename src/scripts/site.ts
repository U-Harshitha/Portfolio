// Everything interactive except the 3D model itself (that's laptop.ts, loaded on demand).
import type { LaptopApi } from './laptop';

const root = document.documentElement;
const $ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => el.querySelector(s) as T | null;
const $$ = <T extends Element = HTMLElement>(s: string, el: ParentNode = document) => Array.from(el.querySelectorAll(s)) as T[];
function safe<T>(fn: () => T): T | null { try { return fn(); } catch { return null; } }
const store = {
  get: (k: string, s: Storage | null = safe(() => localStorage)) => safe(() => s?.getItem(k) ?? null),
  set: (k: string, v: string, s: Storage | null = safe(() => localStorage)) => safe(() => s?.setItem(k, v)),
};
// on phones the machine is a phone (decided before paint in Base.astro)
const isPhone = root.classList.contains('phone-model');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms: number) => new Promise((r) => setTimeout(r, still ? 0 : ms));
const data = JSON.parse($('#laptop-data')!.textContent!) as {
  parts: { id: string; color: string; title: string; aspect: string; joke: string; phoneTitle: string; phoneJoke: string }[];
  stickers: { id: string; icon: string; title: string; text: string; todo: boolean; href: string; cta: string }[];
  order: string[];
};
if (isPhone) data.parts.forEach((p) => { p.title = p.phoneTitle; p.joke = p.phoneJoke; });

/* ───────────── theme ───────────── */
const themeBtn = $('#theme-toggle')!;
const effectiveTheme = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const paintTheme = () => { $('.theme-label', themeBtn)!.textContent = effectiveTheme(); };
themeBtn.addEventListener('click', () => {
  const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next; store.set('theme', next); paintTheme();
});
paintTheme();

/* ───────────── the laptop ───────────── */
let laptop: LaptopApi | null = null;
const hero = $('#hero')!;
const sticky = $('.sticky')!;
const canvas = $<HTMLCanvasElement>('#laptop-canvas')!;
const breakBtn = $('#break-toggle')!;
const labels = new Map<string, HTMLElement>();
$$('.labels [data-part]').forEach((el) => labels.set(el.dataset.part!, el));

// on phones the intro text scrolls away first; the take-apart starts once the phone fills the screen
const lead = () => (isPhone ? ($('.hero-copy', hero)?.offsetHeight ?? 0) : 0);
function progress() {
  const r = hero.getBoundingClientRect();
  const L = lead();
  const span = hero.offsetHeight - innerHeight - L;
  return span > 0 ? Math.min(1, Math.max(0, (-r.top - L) / span)) : 0;
}
const tornEnd = () => hero.offsetTop + hero.offsetHeight - innerHeight;
function onScroll() {
  const p = progress();
  root.style.setProperty('--p', p.toFixed(3));
  root.classList.toggle('torn', p > 0.85);
  root.classList.toggle('scrolled', p > 0.04 || scrollY > hero.offsetHeight * 0.5);
  breakBtn.setAttribute('aria-pressed', String(p > 0.5));
  laptop?.setProgress(still ? (p > 0.5 ? 1 : 0) : p);
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

breakBtn.addEventListener('click', () => {
  scrollTo({ top: progress() > 0.5 ? 0 : tornEnd(), behavior: still ? 'auto' : 'smooth' });
});
$$('[data-action="tear"]').forEach((b) => b.addEventListener('click', (e) => {
  e.preventDefault();
  scrollTo({ top: tornEnd(), behavior: still ? 'auto' : 'smooth' });
}));

const pop = $('#sticker-pop')!;
function showSticker(id: string, at: { x: number; y: number }) {
  const s = data.stickers.find((x) => x.id === id);
  if (!s) return;
  $('.sp-title', pop)!.textContent = s.title;
  const t = $('.sp-text', pop)!;
  t.textContent = s.text;
  t.classList.toggle('todo-inline', s.todo);
  const link = $<HTMLAnchorElement>('.sp-link', pop)!;
  link.hidden = !s.href;
  if (s.href) { link.href = s.href; link.textContent = s.cta || 'Open'; }
  pop.dataset.sticker = id;
  pop.hidden = false;
  const r = sticky.getBoundingClientRect();
  pop.style.left = `${Math.min(r.width - 290, Math.max(12, at.x - r.left - 130))}px`;
  pop.style.top = `${Math.max(70, at.y - r.top - 150)}px`;
  pop.classList.remove('pop-in'); void pop.offsetWidth; pop.classList.add('pop-in');
}
document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !(e.target as Element).closest('#sticker-pop')) pop.hidden = true; });

/* ───────────── rebuild progress ───────────── */
const rebuild = $('#rebuild')!;
const rebuildCount = $('#rebuild-count')!;
function paintRebuild(ids: string[]) {
  const total = data.parts.length;
  rebuildCount.textContent = String(ids.length);
  $$('.rb-dot', rebuild).forEach((d) => d.classList.toggle('in', ids.includes(d.dataset.part!)));
  rebuild.hidden = ids.length === 0;
  rebuild.classList.toggle('done', ids.length >= total);
  root.classList.toggle('rebuilt', ids.length >= total);
}
$('#rebuild-reset')!.addEventListener('click', () => laptop?.reset());

(async () => {
  try {
    const probe = document.createElement('canvas');
    if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) throw new Error('no webgl');
    const { createLaptop } = await import('./laptop');
    laptop = createLaptop({
      canvas,
      model: isPhone ? 'phone' : 'laptop',
      parts: data.parts,
      stickers: data.stickers,
      labels,
      reducedMotion: still,
      onPick: (id) => openRoom(id),
      onSticker: (id, at) => showSticker(id, at),
      onHover: (id) => labels.forEach((el, k) => el.classList.toggle('is-hot', k === id)),
      onInstalled: paintRebuild,
    });
    root.classList.add('webgl');
    if (import.meta.env.DEV) (window as any).__laptop = laptop; // handy for debugging in the dev server only
    const first = !store.get('opened', safe(() => sessionStorage)) && !location.hash && progress() < 0.05;
    if (first && !still) laptop.playIntro(); else laptop.skipIntro();
    store.set('opened', '1', safe(() => sessionStorage));
    onScroll();
    const deep = location.hash.slice(1);
    if (deep && pageFor(deep)) openRoom(deep, { push: false });
  } catch {
    root.classList.add('no-webgl');
    const deep = location.hash.slice(1);
    if (deep && pageFor(deep)) openRoom(deep, { push: false });
  }
})();

/* ───────────── three cursors, wandering between loose parts ───────────── */
const cursorLayer = $('#cursors')!;
const cursors = $$('.cursor', cursorLayer).map((el, i) => ({ el, i, x: NaN, y: NaN, target: '', next: 0, hop: 0 }));
function tickCursors(now: number) {
  requestAnimationFrame(tickCursors);
  if (!laptop || root.classList.contains('room-open') || progress() < 0.8) return;
  const installed = laptop.installed();
  const loose = data.order.filter((id) => !installed.includes(id));
  if (!loose.length) return;
  const box = sticky.getBoundingClientRect();
  cursors.forEach((c) => {
    if (!loose.includes(c.target) || now > c.next) {
      const taken = cursors.filter((o) => o !== c).map((o) => o.target);
      const free = loose.filter((id) => !taken.includes(id) && id !== c.target);
      c.target = (free.length ? free : loose)[Math.floor(Math.random() * (free.length || loose.length))];
      c.next = now + 2600 + c.i * 900 + Math.random() * 1500;
      c.hop = now;
    }
    const p = laptop!.pointAt(c.target);
    const tx = p.x - box.left + 14 + Math.sin(now / 900 + c.i) * 6;
    const ty = p.y - box.top + 58 + Math.cos(now / 1100 + c.i * 2) * 5;
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) return;
    if (!Number.isFinite(c.x)) { c.x = tx; c.y = ty; }
    const k = still ? 1 : 0.05;
    c.x += (tx - c.x) * k;
    c.y += (ty - c.y) * k;
    c.el.style.transform = `translate(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px)`;
    c.el.classList.toggle('arrived', now - c.hop > 1000 && now - c.hop < 1350);
  });
}
requestAnimationFrame(tickCursors);

/* ───────────── X-ray ───────────── */
const xrayBtn = $('#xray-toggle')!;
xrayBtn.addEventListener('click', () => {
  const on = root.dataset.xray !== 'on';
  if (on) root.dataset.xray = 'on'; else delete root.dataset.xray;
  xrayBtn.setAttribute('aria-pressed', String(on));
  laptop?.setXray(on);
});

/* ───────────── rooms: the part flies out, its story slides in ───────────── */
const room = $<HTMLDialogElement>('#room')!;
const scroller = $('#room-scroll')!;
const stageJoke = $('#stage-joke')!;
const stage = $('#room-stage')!;
let current: string | null = null;
let opener: HTMLElement | null = null;
let pushed = false;

const pageFor = (id: string) => $(`.room-page[id="${CSS.escape(id)}"]`, room);
const partInfo = (id: string) => data.parts.find((p) => p.id === id);
function nextOf(id: string) {
  const installed = laptop?.installed() ?? [];
  const order = data.order;
  const start = order.indexOf(id);
  for (let k = 1; k <= order.length; k++) {
    const cand = order[(start + k) % order.length];
    if (cand !== id && !installed.includes(cand)) return cand;
  }
  return null;
}

function fillPage(id: string) {
  const page = pageFor(id)!;
  $$('.room-page.is-current', room).forEach((p) => p.classList.remove('is-current'));
  page.classList.add('is-current');
  page.classList.remove('enter'); void page.offsetWidth; page.classList.add('enter');
  room.style.setProperty('--c', page.style.getPropertyValue('--c'));
  room.dataset.dark = page.dataset.dark ?? 'false';
  const info = partInfo(id);
  stageJoke.textContent = info?.joke ?? '';
  room.classList.toggle('has-part', !!info && !!laptop);
  const nxt = nextOf(id);
  const nb = $('[data-next]', page);
  if (nb) {
    const nn = partInfo(nxt ?? '');
    $('.next-name', nb)!.textContent = nn ? `${nn.title}: ${nn.aspect}` : 'All parts are back in. See it rebuilt';
    nb.dataset.go = nxt ?? '';
  }
  scroller.scrollTop = 0;
}

async function openRoom(id: string, { push = true } = {}) {
  if (!pageFor(id)) return;
  // the 3D stage must be on screen: jump to the torn-down view if we're below it
  // parts always open over the taken-apart laptop, so the split machine sits behind the tint
  if (laptop && partInfo(id) && Math.abs(scrollY - tornEnd()) > 2) { scrollTo({ top: tornEnd() }); onScroll(); }
  if (!room.open) opener = document.activeElement as HTMLElement;
  if (push && location.hash !== `#${id}`) { history.pushState({ part: id }, '', `#${id}`); pushed = true; }
  current = id;
  if (partInfo(id)) laptop?.focus(id);
  fillPage(id);
  if (!room.open) {
    room.showModal();
    root.classList.add('room-open');
    requestAnimationFrame(() => requestAnimationFrame(() => room.classList.add('is-open')));
  }
}

async function goNext(id: string | null) {
  if (!current) return;
  laptop?.release(true); // the part you just read about clicks back into the laptop
  room.classList.add('swapping');
  await wait(420);
  room.classList.remove('swapping');
  if (id) {
    history.replaceState({ part: id }, '', `#${id}`);
    current = id;
    if (partInfo(id)) laptop?.focus(id);
    fillPage(id);
  } else closeUI(false);
}

async function closeUI(install = true) {
  if (!room.open) return;
  if (install) laptop?.release(true);
  room.classList.remove('is-open');
  $$<HTMLVideoElement>('video', room).forEach((v) => v.pause());
  current = null;
  await wait(520);
  room.close();
  root.classList.remove('room-open');
  opener?.focus?.({ preventScroll: true });
}
function close() {
  if (pushed && history.state?.part) { pushed = false; history.back(); return; }
  closeUI();
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

$('#room-close')!.addEventListener('click', close);
room.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
addEventListener('popstate', () => {
  const id = location.hash.slice(1);
  if (id && pageFor(id)) openRoom(id, { push: false }); else closeUI();
});
document.addEventListener('click', (e) => {
  const t = e.target as Element;
  const nxt = t.closest<HTMLElement>('[data-next]');
  if (nxt) { e.preventDefault(); goNext(nxt.dataset.go || null); return; }
  const a = t.closest<HTMLElement>('[data-open]');
  if (!a || !a.dataset.open) return;
  e.preventDefault();
  if (room.open && current !== a.dataset.open) { goNext(a.dataset.open); return; }
  openRoom(a.dataset.open);
});
// drag the showcased part to turn it
let dragX: number | null = null;
stage.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button')) return; dragX = e.clientX; stage.setPointerCapture(e.pointerId); stage.classList.add('dragging'); });
stage.addEventListener('pointermove', (e) => { if (dragX === null) return; laptop?.spinBy((e.clientX - dragX) * 0.012); dragX = e.clientX; });
const endDrag = () => { dragX = null; stage.classList.remove('dragging'); };
stage.addEventListener('pointerup', endDrag);
stage.addEventListener('pointercancel', endDrag);

/* ───────────── media inside rooms ───────────── */
$$('[data-video]').forEach((box) => {
  const v = $<HTMLVideoElement>('video', box)!;
  const btn = $('.video-toggle', box)!;
  const sync = () => { box.classList.toggle('is-playing', !v.paused); btn.setAttribute('aria-pressed', String(!v.paused)); };
  btn.addEventListener('click', () => (v.paused ? v.play().catch(() => {}) : v.pause()));
  v.addEventListener('play', sync); v.addEventListener('pause', sync);
});

/* ───────────── contact command bar: type to filter, Enter opens the top match ───────────── */
$$<HTMLInputElement>('[data-cmdk]').forEach((input) => {
  const bar = input.closest('.cmdk')!;
  const rows = $$<HTMLAnchorElement>('[data-cmdk-row]', bar);
  const empty = $('.cmdk-empty', bar);
  const filter = (): HTMLAnchorElement | null => {
    const q = input.value.trim().toLowerCase();
    let first: HTMLAnchorElement | null = null;
    for (const a of rows) {
      const ok = !q || a.dataset.cmdkRow!.includes(q);
      a.hidden = !ok;
      a.classList.remove('is-first');
      if (ok && !first) first = a;
    }
    if (q && first) first.classList.add('is-first');
    if (empty) empty.hidden = !!first;
    return first;
  };
  input.addEventListener('input', () => { filter(); });
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    filter()?.click();
  });
});

/* ───────────── footer: Bengaluru local time, back to top ───────────── */
const clock = $('[data-clock]');
if (clock) {
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
  const tick = () => { clock.textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);
}
$('[data-top]')?.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); });

