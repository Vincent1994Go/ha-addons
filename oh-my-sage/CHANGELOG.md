# Changelog

## 0.1.7

- 初始移植：基于官方 npm 包 `oh-my-sage-mcp@0.1.7`，以 Streamable HTTP 模式在 HAOS 加载项中常驻运行。
- 支持配置网关地址、Bearer token、Host 白名单、会话回收时间。
- token 留空时自动生成并持久化到 `/data/mcp_token`。
- 规则草稿状态目录重定向到 `/data/oh-my-sage`。
