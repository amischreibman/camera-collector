import { VideoRTC } from './vendor/video-rtc.js';

// Live player element built on go2rtc's VideoRTC (MSE over a local WebSocket).
// Fires 'cam-status' events with detail {state: 'loading'|'playing'|'error', message}.
// Mouse wheel zooms the picture toward the cursor; when zoomed, drag pans it.
const ZOOM_MAX = 8;
const ZOOM_STEP = 1.2;

class CamPlayer extends VideoRTC {
  constructor() {
    super();
    this.mode = 'mse';
    this.media = 'video,audio';
    this.visibilityCheck = false;
    this.zoom = { scale: 1, x: 0, y: 0 };
  }

  // Wheel and drag handlers for digital zoom
  initZoom() {
    this.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const rect = this.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const { scale, x, y } = this.zoom;
      const factor = ev.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;
      const next = Math.min(ZOOM_MAX, Math.max(1, scale * factor));
      // Keep the point under the cursor in place
      const ratio = next / scale;
      this.setZoom(next, px - (px - x) * ratio, py - (py - y) * ratio);
    }, { passive: false });

    this.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0 || this.zoom.scale === 1) return;
      // Stops the tile's drag-to-swap while panning a zoomed picture
      ev.preventDefault();
      const start = { sx: ev.clientX, sy: ev.clientY, x: this.zoom.x, y: this.zoom.y };
      const move = (e) => this.setZoom(this.zoom.scale, start.x + e.clientX - start.sx, start.y + e.clientY - start.sy);
      const up = () => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
        this.classList.remove('panning');
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
      this.classList.add('panning');
    });
  }

  setZoom(scale, x, y) {
    const w = this.clientWidth;
    const h = this.clientHeight;
    // Clamp so the picture always covers the frame
    x = Math.min(0, Math.max(w - w * scale, x));
    y = Math.min(0, Math.max(h - h * scale, y));
    this.zoom = { scale, x, y };
    this.classList.toggle('zoomed', scale > 1);
    if (this.video) {
      this.video.style.transform = scale > 1 ? `translate(${x}px, ${y}px) scale(${scale})` : '';
    }
  }

  status(state, message = '') {
    this.dispatchEvent(new CustomEvent('cam-status', { detail: { state, message }, bubbles: true }));
  }

  oninit() {
    super.oninit();
    this.video.controls = false;
    this.video.muted = true;
    this.video.style.transformOrigin = '0 0';
    this.initZoom();
    this.video.addEventListener('playing', () => this.status('playing'));
    this.video.addEventListener('waiting', () => this.status('loading'));
  }

  onconnect() {
    const started = super.onconnect();
    if (started) this.status('loading');
    return started;
  }

  onopen() {
    const modes = super.onopen();
    this.onmessage.status = (msg) => {
      if (msg.type === 'error') this.status('error', msg.value);
    };
    return modes;
  }

  onclose() {
    const reconnecting = super.onclose();
    if (reconnecting) this.status('loading');
    return reconnecting;
  }
}

customElements.define('cam-player', CamPlayer);
