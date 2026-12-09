import { VideoRTC } from './vendor/video-rtc.js';

// Live player element built on go2rtc's VideoRTC (MSE over a local WebSocket).
// Fires 'cam-status' events with detail {state: 'loading'|'playing'|'error', message}.
class CamPlayer extends VideoRTC {
  constructor() {
    super();
    this.mode = 'mse';
    this.media = 'video,audio';
    this.visibilityCheck = false;
  }

  status(state, message = '') {
    this.dispatchEvent(new CustomEvent('cam-status', { detail: { state, message }, bubbles: true }));
  }

  oninit() {
    super.oninit();
    this.video.controls = false;
    this.video.muted = true;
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
