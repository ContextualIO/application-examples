FROM node:24-bookworm-slim
WORKDIR /app
COPY server.mjs .
USER node
ENV HOST=0.0.0.0
EXPOSE 8080
CMD ["node", "server.mjs"]
