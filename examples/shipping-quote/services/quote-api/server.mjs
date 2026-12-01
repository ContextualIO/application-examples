import { createServer } from "node:http";

const send = (response, status, body) => {
  response.writeHead(status, { "content-type": "application/json" });
  response.end(JSON.stringify(body));
};

export function quoteServer({ ratesOrigin = "http://rates:8081", stage = "local" } = {}) {
  const ratesEndpoint = new URL("/v1/rates", ratesOrigin);

  return createServer(async (request, response) => {
    const url = new URL(request.url, "http://localhost");
    if (request.method !== "GET") return send(response, 405, { error: "method not allowed" });
    if (url.pathname === "/healthz") return send(response, 200, { ok: true, stage });
    if (url.pathname !== "/v1/quote") return send(response, 404, { error: "not found" });

    const postalCode = url.searchParams.get("postalCode") ?? "";
    const parcels = url.searchParams.get("parcels") ?? "";
    if (!/^\d{5}$/.test(postalCode) || !/^(?:[1-9]|10)$/.test(parcels)) {
      return send(response, 400, { error: "Use a five-digit postalCode and 1 to 10 parcels" });
    }

    try {
      const endpoint = new URL(ratesEndpoint);
      endpoint.searchParams.set("postalCode", postalCode);
      const result = await fetch(endpoint, { signal: AbortSignal.timeout(2000), redirect: "error" });
      if (!result.ok) throw new Error("Rates unavailable");
      const { zone, perParcelCents, currency } = await result.json();
      if (!Number.isSafeInteger(perParcelCents)) throw new Error("Invalid rate");
      return send(response, 200, {
        zone,
        parcels: Number(parcels),
        totalCents: perParcelCents * Number(parcels),
        currency,
        stage,
      });
    } catch {
      return send(response, 502, { error: "Rates service unavailable" });
    }
  });
}

if (import.meta.main) {
  quoteServer({
    ratesOrigin: process.env.RATES_ORIGIN,
    stage: process.env.DEPLOY_STAGE ?? "local",
  }).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
}
