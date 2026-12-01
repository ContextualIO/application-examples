import { createServer } from "node:http";

export function dispatchServer({ shift = "daytime" } = {}) {
  return createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    const send = (status, payload) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(payload));
    };

    if (request.method !== "GET") return send(405, { error: "method not allowed" });
    if (url.pathname === "/healthz") return send(200, { ok: true });
    if (url.pathname !== "/v1/dispatch") return send(404, { error: "not found" });

    const priority = url.searchParams.get("priority");
    if (!["urgent", "routine"].includes(priority)) return send(400, { error: "invalid priority" });

    const queue = priority === "routine" ? "next-round" : shift === "after-hours" ? "on-call" : "dispatch";
    send(200, { queue, shift });
  });
}

if (import.meta.main) {
  dispatchServer({ shift: process.env.SHIFT }).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
}
