ARG BUILD_FROM
FROM ${BUILD_FROM}

ARG BUILD_VERSION
ARG BUILD_ARCH

LABEL \
    io.hass.version="${BUILD_VERSION}" \
    io.hass.type="addon" \
    io.hass.arch="${BUILD_ARCH}"

# 上游发布到 npm 的 oh-my-sage-mcp 已包含编译后的 dist/mcp 与最小运行依赖。
# --ignore-scripts 跳过 bufferutil 等原生可选依赖的编译，与上游 Dockerfile 行为一致。
ARG OH_MY_SAGE_VERSION=0.1.7
RUN npm install -g "oh-my-sage-mcp@${OH_MY_SAGE_VERSION}" \
        --ignore-scripts --no-audit --no-fund \
    && npm cache clean --force

ENV NODE_ENV=production \
    MCP_TRANSPORT=http \
    MCP_HTTP_HOST=0.0.0.0 \
    MCP_HTTP_PORT=3790 \
    OH_MY_SAGE_STATE_DIR=/data/oh-my-sage

COPY options.js /options.js
COPY run.sh /run.sh
RUN chmod 755 /run.sh /options.js

EXPOSE 3790

CMD ["/run.sh"]
