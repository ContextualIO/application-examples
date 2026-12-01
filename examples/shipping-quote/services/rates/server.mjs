import { createServer } from "node:http";

const send = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

export function ratesServer({ baseCents = 500, stage = "local" } = {}) {
  if (!Number.isSafeInteger(baseCents) || baseCents < 0) throw new Error("Invalid base rate");

  return createServer((request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (request.method !== "GET") return send(response, 405, { error: "method not allowed" });
    if (url.pathname === "/healthz") return send(response, 200, { ok: true, stage });
    if (url.pathname !== "/v1/rates") return send(response, 404, { error: "not found" });

    const postalCode = url.searchParams.get("postalCode") ?? "";
    if (!/^\d{5}$/.test(postalCode)) {
      return send(response, 400, { error: "postalCode must contain five digits" });
    }

    const zone = postalCode.startsWith("55") ? "local" : "national";
    return send(response, 200, {
      zone,
      perParcelCents: baseCents + (zone === "local" ? 0 : 250),
      currency: "USD",
      stage,
    });
  });
}

if (import.meta.main) {
  ratesServer({
    baseCents: Number(process.env.BASE_CENTS ?? 500),
    stage: process.env.DEPLOY_STAGE ?? "local",
  }).listen(Number(process.env.PORT ?? 8081), "0.0.0.0");
}
