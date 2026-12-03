import express from "express";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export const createApp = (title: string, stage: string) => {
  const app = express();

  app.get("/", (_request, response) => {
    response.type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(title)}</h1>
      <p>Stage: <code>${escapeHtml(stage)}</code></p>
      <p>Public Site served privately behind the managed Site gateway.</p>
      <p>Status JSON: <a href="/api/status">/api/status</a></p>
    </main>
  </body>
</html>`);
  });

  app.get("/api/status", (_request, response) => {
    response.json({ stage, status: "ok", title });
  });

  return app;
};
