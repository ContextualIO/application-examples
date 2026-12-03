FROM node:24-bookworm-slim AS build
WORKDIR /site
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY astro.config.mjs tsconfig.json config.json ./
COPY src/ ./src/
RUN pnpm build

FROM node:24-bookworm-slim
WORKDIR /site
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile
COPY --from=build /site/dist/ ./dist/
COPY docker/worker-shutdown.mjs ./docker/worker-shutdown.mjs
USER 10001:10001
ENV NODE_ENV=production HOST=127.0.0.1 PORT=4321
EXPOSE 4321
CMD ["node", "--import", "./docker/worker-shutdown.mjs", "dist/server/entry.mjs"]
