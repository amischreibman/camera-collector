'use strict';

// Pure helpers that turn the user's camera list into go2rtc stream definitions.
// Every camera gets two go2rtc streams:
//   <id>     - low resolution stream, used in the grid
//   <id>_hd  - high resolution stream, used when a tile is maximized

const CAMERA_TYPES = ['reolink', 'reolink-battery', 'rtsp', 'xiaomi', 'remote'];

// Local RTSP port of the bundled bairelay (Reolink battery cameras)
const BAIRELAY_PORT = 11985;

function enc(value) {
  return encodeURIComponent(value || '');
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

// Reolink NVR / camera RTSP paths: h264Preview_01_sub, h264Preview_01_main ...
function reolinkUrl(cam, quality) {
  const port = cam.port || 554;
  const auth = cam.username ? `${enc(cam.username)}:${enc(cam.password)}@` : '';
  const channel = pad2(cam.channel || 1);
  const prefix = cam.pathPrefix || 'h264Preview';
  return `rtsp://${auth}${cam.host}:${port}/${prefix}_${channel}_${quality}`;
}

// Adds query parameters to an xiaomi:// URL that go2rtc's Xiaomi login produced
function xiaomiUrl(cam, quality) {
  const url = new URL(cam.url);
  url.searchParams.set('subtype', quality);
  // Camera in another network: connect through Xiaomi's CS2 servers instead of the LAN
  if (cam.remote) {
    url.searchParams.set('p2p', 'server');
  } else {
    url.searchParams.delete('p2p');
  }
  if (Number(cam.lens) === 2) {
    url.searchParams.set('channel', '2');
  } else {
    url.searchParams.delete('channel');
  }
  // URLSearchParams encodes nothing go2rtc needs here, keep the URL readable
  return url.toString();
}

// A stream served by another go2rtc (for example at a different site, reached over a VPN such as Tailscale)
function remoteUrl(cam, stream) {
  const server = new URL(cam.server);
  const auth = cam.username ? `${enc(cam.username)}:${enc(cam.password)}@` : '';
  const port = cam.rtspPort || 8554;
  return `rtsp://${auth}${server.hostname}:${port}/${stream}`;
}

function sourcesFor(cam) {
  switch (cam.type) {
    case 'reolink':
      return { sd: reolinkUrl(cam, 'sub'), hd: reolinkUrl(cam, 'main') };
    case 'reolink-battery':
      // Served by the local bairelay under the camera id
      return {
        sd: `rtsp://127.0.0.1:${BAIRELAY_PORT}/${cam.id}/sub`,
        hd: `rtsp://127.0.0.1:${BAIRELAY_PORT}/${cam.id}/main`,
      };
    case 'rtsp':
      return { sd: cam.url, hd: cam.urlHd || cam.url };
    case 'xiaomi':
      return { sd: xiaomiUrl(cam, 'sd'), hd: xiaomiUrl(cam, 'hd') };
    case 'remote':
      return { sd: remoteUrl(cam, cam.stream), hd: remoteUrl(cam, cam.streamHd || cam.stream) };
    default:
      throw new Error(`Unknown camera type: ${cam.type}`);
  }
}

// Returns {streamName: sourceUrl} for every camera that has enough settings
function buildStreams(cameras) {
  const streams = {};
  for (const cam of cameras || []) {
    try {
      if (!isComplete(cam)) continue;
      const { sd, hd } = sourcesFor(cam);
      streams[cam.id] = sd;
      streams[`${cam.id}_hd`] = hd;
    } catch (err) {
      // A broken camera entry must not stop the other cameras
      console.warn(`Skipping camera ${cam.id}: ${err.message}`);
    }
  }
  return streams;
}

function isComplete(cam) {
  if (!cam || !cam.id || !CAMERA_TYPES.includes(cam.type)) return false;
  switch (cam.type) {
    case 'reolink':
      return Boolean(cam.host);
    case 'reolink-battery':
      return Boolean((cam.uid || cam.host) && cam.password);
    case 'rtsp':
      return Boolean(cam.url);
    case 'xiaomi':
      return Boolean(cam.url);
    case 'remote':
      return Boolean(cam.server && cam.stream);
    default:
      return false;
  }
}

// Full go2rtc config for the app's own go2rtc process (only reachable from this PC)
function buildGo2rtcConfig(cameras, apiPort) {
  return {
    api: { listen: `127.0.0.1:${apiPort}`, origin: '*' },
    rtsp: { listen: '' },
    webrtc: { listen: '' },
    srtp: { listen: '' },
    log: { level: 'info' },
    streams: buildStreams(cameras),
  };
}

module.exports = { CAMERA_TYPES, BAIRELAY_PORT, buildStreams, buildGo2rtcConfig, sourcesFor, isComplete };
