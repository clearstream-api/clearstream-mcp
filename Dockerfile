FROM node:22-alpine

WORKDIR /app
COPY package.json ./
COPY bin ./bin
COPY src ./src

USER node
ENTRYPOINT ["node", "/app/bin/clearstream-mcp.mjs"]
