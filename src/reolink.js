'use strict';

// Minimal client for the Reolink HTTP API (NVRs and cameras), used to find the
// NVR channels that have a camera connected.

const TIMEOUT_MS = 8000;

async function apiCall(baseUrl, cmd, param, token) {
  const query = new URLSearchParams({ cmd });
  if (token) query.set('token', token);
  const res = await fetch(`${baseUrl}/api.cgi?${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify([{ cmd, action: 0, param: param || {} }]),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const item = Array.isArray(data) ? data[0] : data;
  if (!item || item.code !== 0) {
    const detail = item && item.error ? item.error.detail || item.error.rspCode : 'unknown error';
    throw new Error(`${cmd}: ${detail}`);
  }
  return item.value;
}

// Turns a GetChannelstatus value into [{channel (1-based, like the app), name, online}]
function parseChannelStatus(value) {
  const list = (value && value.status) || [];
  return list
    .map((s) => ({
      channel: Number(s.channel) + 1,
      name: String(s.name || '').trim(),
      online: Number(s.online) === 1,
    }))
    .sort((a, b) => a.channel - b.channel);
}

async function reolinkChannels({ host, username, password, httpPort }) {
  if (!host) throw new Error('חסרה כתובת ה-NVR');
  const baseUrl = `http://${host}${httpPort && Number(httpPort) !== 80 ? `:${httpPort}` : ''}`;
  let login;
  try {
    login = await apiCall(baseUrl, 'Login', {
      User: { Version: '0', userName: username || 'admin', password: password || '' },
    });
  } catch (err) {
    throw new Error(`ההתחברות ל-NVR נכשלה (${err.message})`);
  }
  const token = login && login.Token && login.Token.name;
  try {
    const status = await apiCall(baseUrl, 'GetChannelstatus', {}, token);
    return parseChannelStatus(status);
  } finally {
    // The NVR allows only a few sessions, release this one
    apiCall(baseUrl, 'Logout', {}, token).catch(() => {});
  }
}

module.exports = { reolinkChannels, parseChannelStatus };
