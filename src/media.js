import * as THREE from 'three';
const base = import.meta.env.BASE_URL + 'clips/';
// A video whose texture uploads only when a new frame has been decoded.
export class Clip {
  constructor(name, { mips = false } = {}) {
    this.name = name; this.on = false; this.loaded = false; this.seen = false; this.fresh = false;
    const v = this.v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none'; v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    const t = this.tex = new THREE.Texture(v);
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
    this.ready = new Promise(r => { v.addEventListener('loadeddata', () => { v.width = v.videoWidth; v.height = v.videoHeight; this.fresh = true; r(this); }, { once: true }); v.addEventListener('error', () => r(this), { once: true }); });
    if (v.requestVideoFrameCallback) { const f = () => { this.fresh = true; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); }
    else v.addEventListener('timeupdate', () => { this.fresh = true; });
  }
  load() { if (!this.loaded) { this.loaded = true; this.v.preload = 'auto'; this.v.src = base + this.name + '.mp4'; this.v.load(); } return this.ready; }
  play(yes) { if (yes === this.on) return; this.on = yes; if (yes) { this.load(); this.v.play().catch(() => { this.on = false; }); } else this.v.pause(); }
  update() { if (this.fresh && this.v.readyState >= 2) { this.tex.needsUpdate = true; this.fresh = false; this.seen = true; } }
  get stacked() { return this.v.videoHeight > this.v.videoWidth ? 1 : 0; } // colour above, matte below
  get aspect() { const w = this.v.videoWidth || 16, h = this.v.videoHeight || 9; return this.stacked ? w / (h / 2) : w / h; }
}
