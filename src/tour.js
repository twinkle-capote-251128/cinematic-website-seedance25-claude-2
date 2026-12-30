import { DATES } from './content.js';
import { reduced } from './clock.js';
export class Tour {
  constructor() {
    this.el = document.querySelector('#tour'); const html = DATES.map(([c, v, d, x], i) => `<li class="row${x ? ' gone' : ''}" data-i="${i}"><span class="city">${c}</span><span class="meta"><span>${v}</span><time>${d}</time>${x ? '<span>Sold out</span>' : ''}</span></li>`).join('');
    this.el.querySelectorAll('.rows').forEach(r => { r.innerHTML = html; }); this.out = [...this.el.querySelectorAll('.outline .row')]; this.fill = [...this.el.querySelectorAll('.knock .row')];
    this.rev = this.el.querySelector('.reveal'); this.v = this.el.querySelector('video'); this.cur = -1; this.r = 0; this.x = this.y = this.tx = this.ty = 0; this.touch = matchMedia('(hover:none)').matches;
    if (!this.touch) this.out.forEach((r, i) => { if (DATES[i][3]) return; r.addEventListener('pointerenter', e => { this.hit(i); this.move(e, true); }); r.addEventListener('pointermove', e => this.move(e)); r.addEventListener('pointerleave', () => this.leave(i)); });
  }
  load() { if (!this.v.src) { this.v.preload = 'auto'; this.v.src = import.meta.env.BASE_URL + 'clips/tour.mp4'; } }
  move(e, jump) { this.cx = e.clientX; this.cy = e.clientY; this.follow = true; this.aim(); if (jump || this.r < 4) { this.x = this.tx; this.y = this.ty; } }
  aim() { const b = this.el.getBoundingClientRect(); this.tx = this.cx - b.left; this.ty = this.cy - b.top; }
  hit(i) { if (this.cur === i) return; this.set(this.cur, false); this.cur = i; this.shown !== i && (this.r = 0); this.shown = i; this.fill.forEach((f, k) => f.classList.toggle('shown', k === i)); this.set(i, true); }
  leave(i) { if (this.cur === i) { this.set(i, false); this.cur = -1; } }
  set(i, y) { if (i >= 0) { this.out[i].classList.toggle('hot', y); this.fill[i].classList.toggle('hot', y); } }
  update(dt, vis) {
    if (vis && this.touch) { const mid = innerHeight * .52; let best = -1, bd = innerHeight * .2; this.out.forEach((r, i) => { if (DATES[i][3]) return; const b = r.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - mid); if (d < bd) { bd = d; best = i; } });
      if (best !== this.cur) { if (best < 0) this.leave(this.cur); else { this.hit(best); const b = this.out[best].getBoundingClientRect(); this.cx = b.left + b.width * .42; this.x = this.cx; } } if (this.cur >= 0) { const b = this.out[this.cur].getBoundingClientRect(); this.cy = b.top + b.height * .4; this.aim(); this.y = this.ty; } }
    const on = this.cur >= 0, R = this.touch ? innerWidth * .95 : Math.max(260, innerWidth * .27);
    this.r += ((on ? R : 0) - this.r) * (1 - Math.exp(-dt * (reduced ? 60 : on ? 5.5 : 2.1))); // leaves slower than it arrives
    const k = 1 - Math.exp(-dt * 11); this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k;
    const live = vis && this.r > 1; if (live !== this.live) { this.live = live; this.rev.style.visibility = live ? 'visible' : 'hidden'; live ? this.v.play().catch(() => {}) : this.v.pause(); }
    if (live) { const s = this.rev.style, top = this.el.getBoundingClientRect().top; s.setProperty('--x', this.x.toFixed(1) + 'px'); s.setProperty('--y', this.y.toFixed(1) + 'px'); s.setProperty('--r', this.r.toFixed(1) + 'px');
      const row = this.out[this.shown], h = row.offsetTop + row.offsetHeight * .4; s.setProperty('--vt', (h - innerHeight * .47).toFixed(0) + 'px'); }
    else if (!on) this.fill[this.shown]?.classList.remove('shown'), this.shown = -1;
  }
}
