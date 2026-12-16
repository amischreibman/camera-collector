'use strict';

// Starts and stops the bundled bairelay process (https://github.com/mgc8/bairelay, AGPL-3.0).
// bairelay talks Reolink's own protocol (Baichuan) to battery cameras, which have no RTSP,
// and serves them as RTSP on 127.0.0.1 so go2rtc can read them like any other camera.

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { BAIRELAY_PORT } = require('./streams');


// TOML basic strings accept the same escapes JSON produces
function tomlString(value) {
  return JSON.stringify(String(value ?? ''));
}

// Builds the bairelay config for every battery camera that has enough settings
function buildBairelayConfig(cameras, port = BAIRELAY_PORT) {
  const lines = [
    '# Written by Camera Collector on every start. Contains camera passwords, do not share.',
    'bind = "127.0.0.1"',
    `bind_port = ${port}`,
    '',
  ];
  for (const cam of batteryCameras(cameras)) {
    lines.push('[[cameras]]');
    lines.push(`name = ${tomlString(cam.id)}`);
    lines.push(`username = ${tomlString(cam.username || 'admin')}`);
    lines.push(`password = ${tomlString(cam.password)}`);
    if (cam.uid) {
      // Battery cameras close their TCP ports while asleep, the UID lets bairelay wake them over UDP
      lines.push(`uid = ${tomlString(cam.uid.trim())}`);
      lines.push('discovery = "local"');
    } else {
      lines.push(`address = ${tomlString(cam.host)}`);
    }
    // Sleep again shortly after nobody is watching, to save the battery
    lines.push('idle_disconnect = true');
    lines.push('');
  }
  return lines.join('\n');
}

function batteryCameras(cameras) {
  return (cameras || []).filter(
    (c) => c && c.id && c.type === 'reolink-battery' && (c.uid || c.host),
  );
}

class Bairelay {
  constructor({ binary, dataDir, log }) {
    this.binary = binary;
    this.dataDir = dataDir;
    this.log = log || (() => {});
    this.proc = null;
  }

  get configFile() {
    return path.join(this.dataDir, 'bairelay.toml');
  }

  start(cameras) {
    if (!batteryCameras(cameras).length) {
      // No battery camera: do not run bairelay and do not keep passwords on disk for it
      fs.rmSync(this.configFile, { force: true });
      return;
    }
    if (!fs.existsSync(this.binary)) {
      throw new Error(`bairelay was not found at ${this.binary}`);
    }
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.writeFileSync(this.configFile, buildBairelayConfig(cameras));
    this.proc = spawn(this.binary, ['-c', this.configFile, 'rtsp'], {
      cwd: this.dataDir,
      windowsHide: true,
    });
    const onData = (chunk) => this.log(`[bairelay] ${chunk.toString()}`);
    this.proc.stdout.on('data', onData);
    this.proc.stderr.on('data', onData);
    this.proc.on('error', (err) => this.log(`[bairelay] failed to start: ${err.message}\n`));
    this.proc.on('exit', (code) => {
      this.log(`[bairelay] exited with code ${code}\n`);
      this.proc = null;
    });
  }

  async stop() {
    if (!this.proc) return;
    const proc = this.proc;
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        proc.kill('SIGKILL');
        resolve();
      }, 3000);
      proc.once('exit', () => {
        clearTimeout(timer);
        resolve();
      });
      proc.kill();
    });
  }

  async restart(cameras) {
    await this.stop();
    this.start(cameras);
  }
}

module.exports = { Bairelay, buildBairelayConfig, batteryCameras };
