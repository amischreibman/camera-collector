'use strict';

// Pan/tilt for Xiaomi cameras through the patched go2rtc (go2rtc-xiaomi-control):
//   POST /api/xiaomi/command?src=<stream>&cmd=0x112&data={"operation":N}
// The command travels over the camera's video connection, so the stream must be playing.
// Operation codes (checked on chuangmi.camera.026c02): 1 left, 2 right, 3 up, 4 down. One call = one motor step.

const PTZ_COMMAND = '0x112';
const DIRECTIONS = ['left', 'right', 'up', 'down'];

function operationFor(direction, cam) {
  let dir = direction;
  if (cam.ptzSwapPan) dir = { left: 'right', right: 'left' }[dir] || dir;
  if (cam.ptzSwapTilt) dir = { up: 'down', down: 'up' }[dir] || dir;
  return { left: 1, right: 2, up: 3, down: 4 }[dir];
}

// Returns {baseUrl, path} of the go2rtc that talks to the camera.
// playingHd tells which of the two streams is shown, the command must go to a playing one.
function ptzRequest(cam, direction, playingHd, localBaseUrl) {
  if (!DIRECTIONS.includes(direction)) throw new Error(`Bad direction: ${direction}`);
  if (!cam.ptz) throw new Error('PTZ is not enabled for this camera');
  const data = JSON.stringify({ operation: operationFor(direction, cam) });

  let baseUrl;
  let src;
  if (cam.type === 'xiaomi') {
    baseUrl = localBaseUrl;
    src = playingHd ? `${cam.id}_hd` : cam.id;
  } else if (cam.type === 'remote') {
    // The remote go2rtc keeps the camera stream playing while this PC pulls it
    const server = new URL(cam.server);
    if (cam.username) {
      server.username = cam.username;
      server.password = cam.password || '';
    }
    baseUrl = server.toString();
    src = playingHd && cam.streamHd ? cam.streamHd : cam.stream;
  } else {
    throw new Error('PTZ is only supported for Xiaomi cameras');
  }

  const query = new URLSearchParams({ src, cmd: PTZ_COMMAND, data });
  return { baseUrl, path: `/api/xiaomi/command?${query}` };
}

module.exports = { ptzRequest, operationFor, DIRECTIONS };
