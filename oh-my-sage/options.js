#!/usr/bin/env node
/*
 * 把 Home Assistant 加载项的 /data/options.json 转换成 run.sh 可 source 的环境文件。
 * 不依赖 jq（node:22-alpine 默认没有 jq）。
 */
'use strict';

const fs = require('fs');
const crypto = require('crypto');

const OPTIONS_PATH = '/data/options.json';
const TOKEN_PATH = '/data/mcp_token';
const ENV_PATH = process.argv[2] || '/tmp/oh-my-sage-options.env';

let options = {};
try {
  options = JSON.parse(fs.readFileSync(OPTIONS_PATH, 'utf8'));
} catch (error) {
  console.error(`[oh-my-sage] 读取 ${OPTIONS_PATH} 失败，使用默认配置: ${error.message}`);
}

const clean = (value) => (value === undefined || value === null ? '' : String(value).trim());
const shellQuote = (value) => "'" + String(value).replace(/'/g, "'\\''") + "'";
const lines = [];
const emit = (key, value) => {
  const text = clean(value);
  if (text !== '') lines.push(`export ${key}=${shellQuote(text)}`);
};

// 米家中枢网关地址。留空时服务仍能启动，首次 mijia_auth 时由客户端传入 gateway_url。
const gatewayUrl = clean(options.gateway_url);
if (gatewayUrl) {
  emit('GATEWAY_URL', gatewayUrl);
} else {
  console.warn('[oh-my-sage] gateway_url 未设置；首次认证时需在 mijia_auth 里传 gateway_url');
}

// Host 白名单：上游不支持通配符，比较的是客户端 URL 里的主机名（不含端口）。
const hostSet = new Set(
  clean(options.allowed_hosts)
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean)
);
hostSet.add('homeassistant.local');
hostSet.add('homeassistant');
hostSet.add('oh-my-sage-mcp');
emit('MCP_ALLOWED_HOSTS', [...hostSet].join(','));

// 会话空闲回收时间（分钟）。上游默认 30。
const ttl = Number(options.session_ttl_minutes);
if (Number.isFinite(ttl) && ttl > 0) {
  emit('MCP_SESSION_TTL_MINUTES', String(ttl));
} else if (options.session_ttl_minutes !== undefined && options.session_ttl_minutes !== '') {
  console.warn('[oh-my-sage] session_ttl_minutes 无效，使用默认值 30');
}

// Bearer token：非回环监听必填。用户没填就自动生成并持久化，避免重启后 token 变化。
let token = clean(options.auth_token);
if (!token) {
  try {
    token = fs.readFileSync(TOKEN_PATH, 'utf8').trim();
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.error(`[oh-my-sage] 读取 ${TOKEN_PATH} 失败，将重新生成: ${error.message}`);
    }
  }
}
if (!token) {
  token = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(TOKEN_PATH, token + '\n', { mode: 0o600 });
    console.info(`[oh-my-sage] 已自动生成访问 token（同时保存到 ${TOKEN_PATH}）: ${token}`);
  } catch (error) {
    console.error(`[oh-my-sage] 无法保存 token 到 ${TOKEN_PATH}: ${error.message}`);
  }
} else {
  console.info('[oh-my-sage] 使用 options 中配置的 auth_token');
}
emit('MCP_AUTH_TOKEN', token);

// 原子写入，避免 run.sh source 到半成品。
const tempPath = `${ENV_PATH}.${process.pid}.tmp`;
fs.writeFileSync(tempPath, lines.join('\n') + '\n', { mode: 0o600 });
fs.renameSync(tempPath, ENV_PATH);
