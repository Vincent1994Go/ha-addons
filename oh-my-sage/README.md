# oh-my-sage MCP（Home Assistant Add-on）

把 [oh-my-sage](https://github.com/allocnode/oh-my-sage) 的 Docker 部署方式移植成 HAOS 加载项：容器内以 Streamable HTTP 模式常驻运行 `oh-my-sage-mcp`，供 Claude Desktop / Cursor / Cline / OpenCode 等 MCP 客户端连接。

## 与上游 Docker 部署的差异

| 项目 | 上游 `docker compose` | 本加载项 |
|------|----------------------|----------|
| 镜像来源 | 本地从源码多阶段构建 | 安装官方 npm 包 `oh-my-sage-mcp@0.1.7`（已含编译产物） |
| 配置入口 | `deploy/.env` | 加载项「配置」页选项 → `/data/options.json` |
| 端口 | `${MCP_PORT:-3790}:3790` | 加载项端口映射 `<宿主端口>:3790`，默认 3790 |
| token | 必填 `MCP_AUTH_TOKEN` | 可填；留空时自动生成并保存到 `/data/mcp_token` |
| 状态目录 | 容器用户状态目录 | `/data/oh-my-sage`（HA 备份可覆盖） |
| 网络 | bridge 即可 | bridge 即可，需能访问米家网关与 `miot-spec.org` |

## 安装

1. 在本仓库已添加到 HA 的加载项源中找到 **oh-my-sage MCP**，安装。
2. 在「配置」页填写：
   - `gateway_url`：米家中枢网关地址，例如 `http://192.168.1.5`。留空也可启动，但首次 `mijia_auth` 时要在工具参数里传 `gateway_url`。
   - `auth_token`：访问密码。留空会自动生成；生成值打印在加载项日志里，并保存在 `/data/mcp_token`。
   - `allowed_hosts`：客户端访问时使用的主机名/IP，逗号分隔、不带端口。例如 `192.168.1.10,nas.local`。**上游不支持通配符**，漏掉的地址访问会返回 403。默认已包含 `homeassistant.local`、`homeassistant`。
   - `session_ttl_minutes`：会话空闲回收分钟数，默认 30。
3. 启动加载项，查看日志确认出现 `starting MCP server on 0.0.0.0:3790/mcp`。
4. 健康检查（无需 token）：`curl http://<HA主机IP>:3790/healthz`，返回 `{"ok":true,...}` 即正常。

## 客户端配置

```json
{
  "mcpServers": {
    "oh-my-sage": {
      "url": "http://<HA主机IP>:3790/mcp",
      "headers": { "Authorization": "Bearer <auth_token>" }
    }
  }
}
```

OpenCode 写法：

```json
{
  "mcp": {
    "oh-my-sage": {
      "type": "remote",
      "url": "http://<HA主机IP>:3790/mcp",
      "oauth": false,
      "headers": { "Authorization": "Bearer <auth_token>" }
    }
  }
}
```

URL 里的主机名/IP 必须与 `allowed_hosts` 中的一项完全一致（不含端口），否则 403。

## 排障

- **403 Host 不在允许列表中**：把客户端 URL 里的主机名或 IP 加进 `allowed_hosts`，重启加载项。
- **401 未授权**：`Authorization` 头里的 token 与服务端不一致；token 可在日志或 `/data/mcp_token` 找到。
- **连接超时**：确认 HA 主机能访问米家网关（WebSocket）和公网 `miot-spec.org`；若网关在特殊网络段，可在 `config.yaml` 中把 `host_network` 设为 `true` 后重装加载项。
- **规则草稿丢失**：草稿 30 分钟过期，状态文件位于 `/data/oh-my-sage/graph-drafts.json`。
- **不要用 Ingress**：上游会严格校验 Host 头，Ingress 改写 Host 会导致 403。

## 升级

上游发布新 npm 版本后，修改 `Dockerfile` 中的 `ARG OH_MY_SAGE_VERSION` 和 `config.yaml` 的 `version`，重新安装/重建加载项即可。
