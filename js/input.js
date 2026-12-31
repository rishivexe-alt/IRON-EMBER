// Keyboard, touch and gamepad, turned into one held state per step. Quick taps are never lost.
(function (QS) {
  'use strict';
  const MOVE = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' }, ACT = { Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyX: 'dash', KeyJ: 'dash', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash' };
  class Input {
    // cb: { action(name, value), active() }
    constructor(stage, stickEl, pads, cb) {
      this.cb = cb; this.stickEl = stickEl; this.held = {}; this.tap = {}; this.btn = new Map(); this.stick = null; this.sx = this.sy = 0; this.pad = { b: [], x: 0, y: 0 };
      addEventListener('keydown', (e) => this.key(e, true)); addEventListener('keyup', (e) => this.key(e, false)); const lose = () => { this.release(); cb.action('blur'); }; addEventListener('blur', lose); document.addEventListener('visibilitychange', () => { if (document.hidden) lose(); });
      addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { this.touch = true; document.body.classList.add('touch'); } }, true); stage.addEventListener('contextmenu', (e) => e.preventDefault());
      stage.addEventListener('pointerdown', (e) => { if (e.target.closest('button,input,#panel') || !cb.active()) return; cb.action('any'); if (e.pointerType !== 'touch' || this.stick != null) return; const r = stage.getBoundingClientRect(); if (e.clientX - r.left > r.width * 0.5) return; try { stage.setPointerCapture(e.pointerId); } catch (_) { /* synthetic pointers */ } this.stick = e.pointerId; this.ox = e.clientX; this.oy = e.clientY; stickEl.hidden = false; stickEl.style.left = e.clientX - r.left + 'px'; stickEl.style.top = e.clientY - r.top + 'px'; stickEl.firstElementChild.style.transform = ''; });
      stage.addEventListener('pointermove', (e) => { if (e.pointerId !== this.stick) return; let x = e.clientX - this.ox, y = e.clientY - this.oy; const d = Math.hypot(x, y), m = 44; if (d > m) { x *= m / d; y *= m / d; } this.sx = d > 9 ? x / m : 0; this.sy = d > 9 ? y / m : 0; stickEl.firstElementChild.style.transform = `translate(${x}px,${y}px)`; });
      for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, (e) => { if (e.pointerId === this.stick) { this.stick = null; this.sx = this.sy = 0; stickEl.hidden = true; } });
      pads.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-pad]'); if (!b) return; e.preventDefault(); e.stopPropagation(); this.touch = true; try { b.setPointerCapture(e.pointerId); } catch (_) { /* synthetic pointers */ } b.classList.add('on'); this.btn.set(e.pointerId, b); this.press(b.dataset.pad, true, 'P'); });
      for (const t of ['pointerup', 'pointercancel']) pads.addEventListener(t, (e) => { const b = this.btn.get(e.pointerId); if (!b) return; e.stopPropagation(); this.btn.delete(e.pointerId); b.classList.remove('on'); this.press(b.dataset.pad, false, 'P'); });
    }
    press(n, on, src) { this.held[n + src] = on; if (on && this.cb.active()) { this.tap[n] = 1; this.cb.action('any'); } }
    release() { this.held = {}; this.tap = {}; this.stick = null; this.sx = this.sy = 0; this.stickEl.hidden = true; for (const b of this.btn.values()) b.classList.remove('on'); this.btn.clear(); }
    key(e, on) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; const live = this.cb.active(), m = MOVE[e.code], a = ACT[e.code]; if (m) { if (live) e.preventDefault(); this.held[m] = on; return; } if (a) { if (live) e.preventDefault(); if (!e.repeat) { if (!on || live) this.press(a, on, 'K' + e.code); } return; }
      if (!on || e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') this.cb.action('pause'); else if (e.code === 'KeyM') this.cb.action('mute'); else if (e.code === 'KeyF') this.cb.action('full'); else if (e.code === 'KeyR') this.cb.action('retry');
    }
    is(n) { if (this.tap[n]) return true; for (const k in this.held) if (this.held[k] && k.startsWith(n)) return true; return false; }
    // State for one step.
    read() { const h = this.held, p = this.pad; let x = (h.right ? 1 : 0) - (h.left ? 1 : 0), y = (h.down ? 1 : 0) - (h.up ? 1 : 0); if (!x && Math.abs(this.sx) > 0.25) x = Math.sign(this.sx); if (!y && Math.abs(this.sy) > 0.5) y = Math.sign(this.sy); if (!x && Math.abs(p.x) > 0.3) x = Math.sign(p.x); if (!y && Math.abs(p.y) > 0.5) y = Math.sign(p.y); const o = { x, y, jump: this.is('jump'), dash: this.is('dash') }; this.tap = {}; return o; }
    poll() {
      const L = navigator.getGamepads ? navigator.getGamepads() : [], p = this.pad; let g = null; for (const q of L) if (q && q.connected) { g = q; break; } if (!g) { if (p.on) { p.on = false; p.x = p.y = 0; } return; } p.on = true; const is = (i) => !!(g.buttons[i] && g.buttons[i].pressed); p.x = is(14) ? -1 : is(15) ? 1 : g.axes[0] || 0; p.y = is(12) ? -1 : is(13) ? 1 : g.axes[1] || 0;
      for (const [i, n] of [[0, 'jump'], [3, 'jump'], [1, 'dash'], [2, 'dash'], [5, 'dash'], [7, 'dash'], [9, 'pause'], [12, 'nav'], [13, 'nav'], [14, 'nav'], [15, 'nav']]) { const on = is(i); if (on === !!p.b[i]) continue; p.b[i] = on; if (n === 'pause') { if (on) this.cb.action('pause'); } else if (n === 'nav') { if (on && !this.cb.active()) this.cb.action('ui', i); } else if (this.cb.active() || !on) this.press(n, on, 'G' + i); else this.cb.action('ui', i); }
    }
  }
  QS.Input = Input;
})(globalThis.QS);
