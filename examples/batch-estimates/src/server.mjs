import { createServer } from "node:http";

const send = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

export function estimatesServer({ stage = "local" } = {}) {
  return createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (request.method !== "GET") return send(response, 405, { error: "method not allowed" });
    if (url.pathname === "/healthz") return send(response, 200, { ok: true, stage });
    if (url.pathname !== "/v1/estimates") return send(response, 404, { error: "not found" });

    const items = url.searchParams.get("items") ?? "";
    if (!/^(?:[1-9]\d{0,2}|1000)$/.test(items)) {
      return send(response, 400, { error: "items must be an integer from 1 to 1000" });
    }

    const batches = Math.ceil(Number(items) / 25);
    return send(response, 200, { items: Number(items), batches, estimatedSeconds: batches * 3, stage });
  });
}

if (import.meta.main) {
  estimatesServer({ stage: process.env.DEPLOY_STAGE }).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
}
