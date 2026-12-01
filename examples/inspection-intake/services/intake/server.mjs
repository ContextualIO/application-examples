import { createServer } from "node:http";

const send = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

export const intakeServer = ({ checklistOrigin, queue }) => {
  const checklistEndpoint = new URL("/checklist", checklistOrigin);

  return createServer(async (request, response) => {
    if (request.method !== "GET") return send(response, 405, { error: "method not allowed" });
    const url = URL.parse(request.url, "http://localhost");
    if (!url) return send(response, 400, { error: "invalid request URL" });
    if (url.pathname === "/healthz") return send(response, 200, { ok: true });
    if (url.pathname !== "/v1/intake") return send(response, 404, { error: "not found" });

    const equipment = url.searchParams.get("equipment");
    const condition = url.searchParams.get("condition");
    if (equipment !== "forklift" && equipment !== "conveyor") {
      return send(response, 400, { error: "equipment must be forklift or conveyor" });
    }
    if (condition !== "routine" && condition !== "unsafe") {
      return send(response, 400, { error: "condition must be routine or unsafe" });
    }

    try {
      const endpoint = new URL(checklistEndpoint);
      endpoint.searchParams.set("equipment", equipment);
      const result = await fetch(endpoint, { signal: AbortSignal.timeout(2000), redirect: "error" });
      if (!result.ok) return send(response, 502, { error: "checklist service unavailable" });
      const { checks } = await result.json();

      return send(response, 200, {
        equipment,
        priority: condition === "unsafe" ? "urgent" : "routine",
        queue,
        checks,
      });
    } catch {
      return send(response, 502, { error: "checklist service unavailable" });
    }
  });
};

if (import.meta.main) {
  intakeServer({
    checklistOrigin: process.env.CHECKLIST_ORIGIN,
    queue: process.env.INSPECTION_QUEUE ?? "inspections-local",
  }).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
}
