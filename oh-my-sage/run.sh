#!/bin/sh
set -e

DATA_DIR=/data
STATE_DIR="${DATA_DIR}/oh-my-sage"
ENV_FILE=/tmp/oh-my-sage-options.env

mkdir -p "${STATE_DIR}"
chmod 700 "${STATE_DIR}" 2>/dev/null || true

node /options.js "${ENV_FILE}"
. "${ENV_FILE}"

# HTTP 模式固定监听容器内 3790；宿主端口由加载项 ports 映射决定。
export MCP_TRANSPORT=http
export MCP_HTTP_HOST=0.0.0.0
export MCP_HTTP_PORT=3790
# 规则草稿落到加载项持久化目录，重启/升级后仍可恢复。
export OH_MY_SAGE_STATE_DIR="${STATE_DIR}"

echo "[oh-my-sage] gateway: ${GATEWAY_URL:-<未设置，首次认证时传入>}"
echo "[oh-my-sage] allowed hosts: ${MCP_ALLOWED_HOSTS}"
echo "[oh-my-sage] state dir: ${OH_MY_SAGE_STATE_DIR}"
echo "[oh-my-sage] starting MCP server on 0.0.0.0:3790/mcp"

# oh-my-sage-mcp 为全局安装的 CLI，不依赖特定工作目录。
exec oh-my-sage-mcp --http
