FROM node:22-alpine

WORKDIR /app

COPY package.json server.json glama.json README.md ./
COPY bin ./bin
COPY src ./src

RUN chmod +x ./bin/clearstream-mcp.mjs

ENTRYPOINT ["node", "/app/bin/clearstream-mcp.mjs"]
