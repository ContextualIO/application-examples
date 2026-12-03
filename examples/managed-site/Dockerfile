FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile
COPY src/ ./src/
USER 10001:10001
ENV NODE_ENV=production HOST=127.0.0.1 PORT=4321
EXPOSE 4321
CMD ["node", "src/index.ts"]
