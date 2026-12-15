FROM node:24-slim
WORKDIR /app
RUN npm install --no-audit --no-fund @modelcontextprotocol/sdk@1 zod@3
COPY server.js agent.js ./
COPY public public
USER node
CMD ["node","server.js"]
