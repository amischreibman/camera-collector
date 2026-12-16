'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { buildStreams, buildGo2rtcConfig } = require('../src/streams');
const { ptzRequest } = require('../src/ptz');

test('reolink NVR channel builds sub and main RTSP URLs', () => {
  const streams = buildStreams([
    { id: 'c1', type: 'reolink', host: '10.0.0.5', username: 'admin', password: 'p@ss:1', channel: 3 },
  ]);
  assert.strictEqual(streams.c1, 'rtsp://admin:p%40ss%3A1@10.0.0.5:554/h264Preview_03_sub');
  assert.strictEqual(streams.c1_hd, 'rtsp://admin:p%40ss%3A1@10.0.0.5:554/h264Preview_03_main');
});

test('xiaomi dual camera: lens 2 adds channel=2, quality is set', () => {
  const url = 'xiaomi://123:de@192.168.1.9?did=555&model=xiaomi.camera.abc';
  const streams = buildStreams([
    { id: 'top', type: 'xiaomi', url, lens: '1' },
    { id: 'bottom', type: 'xiaomi', url, lens: '2' },
  ]);
  assert.match(streams.top, /subtype=sd/);
  assert.doesNotMatch(streams.top, /channel=/);
  assert.match(streams.top_hd, /subtype=hd/);
  assert.match(streams.bottom, /channel=2/);
  assert.doesNotMatch(streams.top, /p2p=/);
  assert.match(streams.bottom, /^xiaomi:\/\/123:de@192\.168\.1\.9\?did=555/);
});

test('remote site camera pulls RTSP from the remote go2rtc', () => {
  const streams = buildStreams([
    { id: 'r', type: 'remote', server: 'http://100.64.0.10:1984', stream: 'xiaomi_top', streamHd: 'xiaomi_top_hd' },
  ]);
  assert.strictEqual(streams.r, 'rtsp://100.64.0.10:8554/xiaomi_top');
  assert.strictEqual(streams.r_hd, 'rtsp://100.64.0.10:8554/xiaomi_top_hd');
});

test('incomplete cameras are skipped, others kept', () => {
  const streams = buildStreams([
    { id: 'a', type: 'reolink' },
    { id: 'b', type: 'rtsp', url: 'rtsp://x/1' },
  ]);
  assert.deepStrictEqual(Object.keys(streams), ['b', 'b_hd']);
});

test('go2rtc config listens only on localhost', () => {
  const cfg = buildGo2rtcConfig([], 11984);
  assert.strictEqual(cfg.api.listen, '127.0.0.1:11984');
  assert.strictEqual(cfg.rtsp.listen, '');
});

test('ptz request for local xiaomi targets the playing stream', () => {
  const cam = { id: 'top', type: 'xiaomi', ptz: true };
  const r = ptzRequest(cam, 'left', false, 'http://127.0.0.1:11984');
  assert.strictEqual(r.baseUrl, 'http://127.0.0.1:11984');
  const q = new URLSearchParams(r.path.split('?')[1]);
  assert.strictEqual(q.get('src'), 'top');
  assert.strictEqual(q.get('cmd'), '0x112');
  assert.deepStrictEqual(JSON.parse(q.get('data')), { operation: 1 });
  const hd = ptzRequest({ ...cam, ptzSwapPan: true }, 'left', true, 'http://127.0.0.1:11984');
  const qh = new URLSearchParams(hd.path.split('?')[1]);
  assert.strictEqual(qh.get('src'), 'top_hd');
  assert.deepStrictEqual(JSON.parse(qh.get('data')), { operation: 2 });
});

test('ptz request for remote camera goes to the remote go2rtc', () => {
  const cam = { id: 'r', type: 'remote', server: 'http://100.64.0.10:1984', stream: 'xtop', ptz: true };
  const r = ptzRequest(cam, 'down', false, 'http://127.0.0.1:11984');
  assert.strictEqual(r.baseUrl, 'http://100.64.0.10:1984/');
  assert.match(r.path, /src=xtop/);
});

test('ptz refused when not enabled', () => {
  assert.throws(() => ptzRequest({ id: 'x', type: 'xiaomi' }, 'up', false, 'http://127.0.0.1:1'));
});

test('xiaomi camera in another network connects through the CS2 servers', () => {
  const url = 'xiaomi://123:de@192.168.1.9?did=555&model=xiaomi.camera.abc';
  const streams = buildStreams([{ id: 'x', type: 'xiaomi', url, lens: '1', remote: true }]);
  assert.match(streams.x, /p2p=server/);
  assert.match(streams.x_hd, /p2p=server/);
});

test('reolink battery camera reads from the local bairelay', () => {
  const { sourcesFor, isComplete, BAIRELAY_PORT } = require('../src/streams');
  const cam = { id: 'camabc', type: 'reolink-battery', uid: 'UID1', password: 'p' };
  assert.ok(isComplete(cam));
  assert.ok(!isComplete({ ...cam, password: '' }));
  assert.deepStrictEqual(sourcesFor(cam), {
    sd: `rtsp://127.0.0.1:${BAIRELAY_PORT}/camabc/sub`,
    hd: `rtsp://127.0.0.1:${BAIRELAY_PORT}/camabc/main`,
  });
});

test('bairelay config uses the uid, escapes the password and listens on localhost only', () => {
  const { buildBairelayConfig } = require('../src/bairelay');
  const toml = buildBairelayConfig([
    { id: 'camabc', type: 'reolink-battery', uid: ' UID1 ', password: 'a"b\\c' },
    { id: 'camxyz', type: 'reolink', host: '1.2.3.4' },
  ]);
  assert.match(toml, /bind = "127\.0\.0\.1"/);
  assert.match(toml, /name = "camabc"/);
  assert.match(toml, /uid = "UID1"/);
  assert.match(toml, /password = "a\\"b\\\\c"/);
  assert.match(toml, /idle_disconnect = true/);
  assert.doesNotMatch(toml, /camxyz/);
});
