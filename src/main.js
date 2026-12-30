import * as THREE from 'three';
import gsap from 'gsap';
import Lenis from 'lenis';
import { clock, tick, reduced } from './clock.js';
import { Hero } from './hero.js';
import { Interlude } from './interlude.js';
import { Arch } from './arch.js';
import { Tour } from './tour.js';
import { Close } from './close.js';
import { TRACKS } from './content.js';

const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ss = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const canvas = $('#stage'); const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
gl.outputColorSpace = THREE.LinearSRGBColorSpace; THREE.ColorManagement.enabled = false; gl.autoClear = false; gl.setClearColor(0x05070d, 1);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const hero = new Hero(), inter = new Interlude(), arch = new Arch(), tour = new Tour(), close = new Close();
const lenis = new Lenis({ duration: 1.2, smoothWheel: !reduced }); history.scrollRestoration = 'manual';

// tiling noise, made once
{ const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const n = 128 + (Math.random() + Math.random() - 1) * 150; d.data[i] = n; d.data[i + 1] = n; d.data[i + 2] = n; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); $('#grain').style.backgroundImage = `url(${c.toDataURL()})`; }

let W, H, view, S = {}, quality = Math.min(devicePixelRatio, 2);
const secs = ['hero', 'interlude', 'discography', 'tour', 'close'].map(i => $('#' + i));
function size() {
  W = innerWidth; H = canvas.clientHeight || innerHeight; view = W / H; gl.setPixelRatio(quality); gl.setSize(W, H, false); arch.resize(view);
  secs.forEach(e => { S[e.id] = { top: e.offsetTop, h: e.offsetHeight }; });
}
const prog = (id, y) => clamp((y - S[id].top) / (S[id].h - innerHeight)); // progress while pinned
let lw = 0; addEventListener('resize', () => { size(); if (Math.abs(innerWidth - lw) > 2) { lw = innerWidth; clearTimeout(size.t); size.t = setTimeout(() => inter.layout(W, H), 120); } });

// cursor: layers ease slowly, beams answer fast
const m = { x: 0, slow: 0, fast: 0 }; addEventListener('pointermove', e => { if (e.pointerType !== 'touch') m.x = e.clientX / innerWidth * 2 - 1; }, { passive: true });

// drag, velocity, keys
{ const el = $('#arch'); let x0 = 0, o0 = 0, lx = 0, lt = 0, v = 0, id = null; const per = () => Math.max(260, innerWidth * .3);
  const up = () => { if (id === null) return; id = null; el.classList.remove('drag'); arch.dragging = false; const s = arch.scrollRot; arch.offT = Math.round(s + arch.offT + clamp(v * .16, -1.4, 1.4)) - Math.round(s) + (arch.idle ? 0 : Math.round(s) - s); };
  el.addEventListener('pointerdown', e => { id = e.pointerId; x0 = lx = e.clientX; lt = performance.now(); v = 0; if (arch.idle) arch.offT += Math.round(arch.scrollRot + arch.offT) - (arch.scrollRot + arch.offT); o0 = arch.offT; arch.dragging = true; el.classList.add('drag'); el.setPointerCapture(id); });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const n = performance.now(); arch.offT = o0 - (e.clientX - x0) / per(); v = v * .6 - (e.clientX - lx) / per() / Math.max(8, n - lt) * 1000 * .4; lx = e.clientX; lt = n; });
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); arch.offT += d; } }); }

// track title: the old one falls away as the new one rises
let shown = -1; function title(i) { if (i === shown) return; const box = $('#title'), dir = shown < 0 ? 1 : 1; shown = i; const k = TRACKS[i];
  [...box.children].forEach(o => { gsap.killTweensOf(o); gsap.to(o, { yPercent: 55, opacity: 0, clipPath: 'inset(-10% -10% 100% -10%)', duration: .5, ease: 'expo.in', onComplete: () => o.remove() }); });
  const n = document.createElement('div'); n.className = 'track'; n.innerHTML = `<b></b><small></small>`; n.firstChild.textContent = k.t; n.lastChild.textContent = `Side ${i < 4 ? 'A' : 'B'}, track ${i % 4 + 1}, ${k.len}`; box.append(n);
  gsap.fromTo(n, { yPercent: 70 * dir, opacity: 0, clipPath: 'inset(100% -10% -10% -10%)' }, { yPercent: 0, opacity: 1, clipPath: 'inset(-20% -10% -30% -10%)', duration: 1.3, delay: .22, ease: 'expo.out' }); }

let started = false, startAt = 0, lastY = 0, still = 0, last = performance.now(), slowFrames = 0, frames = 0, nm = $('.name'), note = $('.hero-note'), lastEl = $('.last span'), coda = $('.coda');
function frame(now) {
  requestAnimationFrame(frame); lenis.raf(now); const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .05); if (!started) return;
  const y = scrollY, h = innerHeight; still = Math.abs(y - lastY) > .6 ? 0 : still + dt; lastY = y;
  // resolution gives way before motion does
  if (raw < .25 && !window.__lock) { frames++; if (raw > .0215) slowFrames++; if (frames >= 90) { if (slowFrames > 36 && quality > .6) { quality = Math.max(.6, quality * .82); gl.setPixelRatio(quality); gl.setSize(W, H, false); } frames = slowFrames = 0; } }
  const pc = clamp((y - S.close.top + h * .6) / (S.close.h - h * .4)); clock.rate = 1 - ss(pc, .25, .9) * .8; clock.level = 1 - ss(pc, .45, .93); tick(dt);
  m.slow += (m.x - m.slow) * (1 - Math.exp(-dt * 2.6)); m.fast += (m.x - m.fast) * (1 - Math.exp(-dt * 9));
  $('#grain').style.transform = reduced ? '' : `translate(${(clock.t * 24 | 0) * 53 % 128}px,${(clock.t * 24 | 0) * 97 % 128}px)`;

  const ph = prog('hero', y), pi = prog('interlude', y), pd = clamp((y - S.discography.top) / (S.discography.h - h));
  const heroOn = y < S.interlude.top - 1, intOn = y > S.interlude.top - h && y < S.discography.top + h * .3, archTop = S.discography.top - h * 1.02, archOn = y > archTop && y < S.tour.top + h * .1, sliver = y < h * 1.1, tourOn = y > S.tour.top - h && y < S.close.top + h * .2, closeOn = y > S.close.top - h;
  const t0 = clock.t - startAt;

  // copy
  nm.classList.toggle('on', t0 > 2 && ph < .5); note.classList.toggle('on', t0 > 2.7 && ph < .3); nm.style.transform = `translateY(${(-ph * 34).toFixed(2)}vh)`;
  // loading, one section ahead
  if (y > h * .4 || t0 > 5) inter.clip.load(); if (y > S.interlude.top - h) arch.load(); if (y > S.discography.top + h * 3) { tour.load(); } if (y > S.tour.top - h * 1.5) close.clip.load();

  hero.play(heroOn); inter.clip.play(intOn && !heroOn || (y > S.interlude.top - h * .5 && intOn)); close.clip.play(closeOn && pc < .985); tour.update(dt, tourOn);
  gl.clear();
  if (heroOn) { hero.sync(dt); const lift = ph; hero.update(lift, m.slow, m.fast, view); hero.u.uDim.value = 1 - ss(y, S.interlude.top - h * .85, S.interlude.top - h * .08); hero.u.uIn.value = reduced ? 1 : 1 - Math.pow(1 - clamp(t0 / 1.6), 4); gl.render(hero.scene, cam); }
  // the arch: a sliver under the hero, then a horizon after the interlude
  const rise = ss(y, archTop, S.discography.top + h * .18);
  if (archOn || sliver) {
    if (sliver && !archOn) { arch.see.value = 1 - ss(ph, .02, .3); arch.scrollRot = 0; arch.idle = true; arch.update(dt, (view < 1 ? .50 : .555) - ph * .5, ph < .3); arch.back.visible = false; if (ph < .32) gl.render(arch.scene, arch.cam); }
    else { arch.see.value = 1; arch.back.visible = true; }
  }
  if (intOn) { inter.update(pi, view); inter.u.uDim.value = ss(y, S.interlude.top - h * .55, S.interlude.top - h * .02); inter.u.uRise.value = ss(y, archTop + h * .25, S.discography.top + h * .1); gl.render(inter.scene, cam); }
  if (archOn) { const sp = clamp((pd - .06) / .88); arch.scrollRot = sp * 7; arch.idle = still > .16; arch.update(dt, rise, y > archTop); const out = ss(y, S.tour.top - h * .9, S.tour.top); arch.see.value = 1 - out * .9; gl.render(arch.scene, arch.cam); if (rise > .86) title(arch.center); else if (shown >= 0 && y < S.discography.top) { shown = -1; [...$('#title').children].forEach(o => gsap.to(o, { yPercent: 60, clipPath: 'inset(-10% -10% 100% -10%)', duration: .45, ease: 'expo.in', onComplete: () => o.remove() })); } }
  else if (!sliver || ph >= .32) arch.quiet();
  if (closeOn) { close.update(pc, view); close.u.uSee.value = 1; gl.render(close.scene, cam); const e = 1 - Math.pow(1 - clamp((pc - .16) / .3), 4); lastEl.style.transform = `translateY(${((1 - e) * 108).toFixed(2)}%)`; lastEl.style.setProperty('--l', ((1 - ss(pc, .30, .46) * .35) * (1 - ss(pc, .66, 1) * .9) * 100).toFixed(1) + '%'); coda.classList.toggle('on', pc > .6); }
  if (window.__probe) window.__probe(raw * 1000, { ph, pi, pd, pc });
}

async function start() {
  size(); lw = innerWidth; lenis.stop(); scrollTo(0, 0);
  const wait = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
  await wait(Promise.all([document.fonts.load('400 80px "Instrument Serif"'), document.fonts.load('400 16px Satoshi')]).catch(() => {}), 4000);
  await wait(Promise.all([hero.load(), arch.loadFirst()]), 15000); size(); inter.layout(W, H);
  gl.compile(hero.scene, cam); gl.compile(inter.scene, cam); gl.compile(arch.scene, arch.cam); gl.compile(close.scene, cam);
  hero.play(true); started = true; startAt = clock.t; last = performance.now(); lenis.start(); document.documentElement.dataset.ready = '1';
}
requestAnimationFrame(frame); start();
document.addEventListener('visibilitychange', () => { if (document.hidden) { hero.play(false); inter.clip.play(false); arch.quiet(); close.clip.play(false); } last = performance.now(); });
// if autoplay was refused, the first touch starts it
addEventListener('pointerdown', () => { if (started) [...hero.clips, inter.clip, close.clip].forEach(c => { if (c.on && c.v.paused) c.v.play().catch(() => {}); }); }, { passive: true });
export { lenis, arch };
if (import.meta.env.DEV) window.__vk = { lenis, arch, S, get quality() { return quality; } };
