'use strict';

// Starts and stops the bundled go2rtc process that connects to the cameras.
// Two config files are passed to go2rtc:
//   go2rtc-auth.yaml    - first file: go2rtc writes the Xiaomi login tokens here, kept between runs
//   go2rtc-streams.yaml - rewritten by the app on every start from the user's camera list

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const YAML = require('yaml');
const { buildGo2rtcConfig } = require('./streams');

class Go2rtc {
  constructor({ binary, dataDir, port, log }) {
    this.binary = binary;
    this.dataDir = dataDir;
    this.port = port;
    this.log = log || (() => {});
    this.proc = null;
    this.stopping = false;
  }

  get authFile() {
    return path.join(this.dataDir, 'go2rtc-auth.yaml');
  }

  get streamsFile() {
    return path.join(this.dataDir, 'go2rtc-streams.yaml');
  }

  writeConfig(cameras) {
    fs.mkdirSync(this.dataDir, { recursive: true });
    if (!fs.existsSync(this.authFile)) {
      fs.writeFileSync(this.authFile, '# Written by go2rtc after a Xiaomi login. Do not share this file.\n');
    }
    const config = buildGo2rtcConfig(cameras, this.port);
    fs.writeFileSync(this.streamsFile, YAML.stringify(config));
  }

  async start(cameras) {
    this.writeConfig(cameras);
    if (!fs.existsSync(this.binary)) {
      throw new Error(`go2rtc was not found at ${this.binary}`);
    }
    this.stopping = false;
    this.proc = spawn(this.binary, ['-c', this.authFile, '-c', this.streamsFile], {
      cwd: this.dataDir,
      windowsHide: true,
    });
    const onData = (chunk) => this.log(chunk.toString());
    this.proc.stdout.on('data', onData);
    this.proc.stderr.on('data', onData);
    this.proc.on('exit', (code) => {
      this.log(`go2rtc exited with code ${code}\n`);
      this.proc = null;
    });
    await this.waitReady();
  }

  async stop() {
    if (!this.proc) return;
    this.stopping = true;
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
    await this.start(cameras);
  }

  async waitReady(timeoutMs = 10000) {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      if (!this.proc) throw new Error('go2rtc stopped while starting, see the log');
      try {
        await this.request('GET', '/api');
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    throw new Error('go2rtc did not start in time');
  }

  // Minimal HTTP client for the local go2rtc API
  request(method, apiPath, body, baseUrl) {
    const url = new URL(apiPath, baseUrl || `http://127.0.0.1:${this.port}`);
    return new Promise((resolve, reject) => {
      const headers = {};
      if (body) headers['Content-Type'] = 'application/x-www-form-urlencoded';
      if (url.username) {
        const user = decodeURIComponent(url.username);
        const pass = decodeURIComponent(url.password);
        headers.Authorization = `Basic ${Buffer.from(`${user}:${pass}`).toString('base64')}`;
        url.username = '';
        url.password = '';
      }
      const client = url.protocol === 'https:' ? https : http;
      const req = client.request(url, { method, headers, timeout: 15000 }, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve({ status: res.statusCode, body: data }));
      });
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', reject);
      if (body) req.write(body);
      req.end();
    });
  }
}

module.exports = { Go2rtc };
