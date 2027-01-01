FROM node:22-alpine

WORKDIR /app

COPY package.json server.json glama.json README.md LICENSE ./
COPY bin ./bin
COPY src ./src
COPY data ./data

USER node

ENTRYPOINT ["node", "/app/bin/server.mjs"]
