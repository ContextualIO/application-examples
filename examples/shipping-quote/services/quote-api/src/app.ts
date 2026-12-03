import express from "express";
import { timingSafeEqual } from "node:crypto";

import { fetchRate } from "./rates.ts";

export const createApp = (options: { apiKey: string; ratesOrigin: string; stage: string }) => {
  const app = express();
  const expectedAuth = Buffer.from(`Bearer ${options.apiKey}`);

  app.use("/v1", (request, response, next) => {
    const supplied = Buffer.from(request.get("authorization") ?? "");
    if (supplied.length !== expectedAuth.length || !timingSafeEqual(supplied, expectedAuth)) {
      return response.status(401).json({ error: "Send Authorization: Bearer <quote API key>" });
    }
    next();
  });

  app.get("/v1/quote", async (request, response) => {
    const { postalCode, parcels } = request.query;
    if (typeof postalCode !== "string" || !/^\d{5}$/.test(postalCode) ||
        typeof parcels !== "string" || !/^(?:[1-9]|10)$/.test(parcels)) {
      return response.status(400).json({ error: "Use a five-digit postalCode and 1 to 10 parcels" });
    }

    try {
      const { zone, perParcelCents, currency } = await fetchRate(options.ratesOrigin, postalCode);
      const count = Number(parcels);
      response.json({ zone, parcels: count, totalCents: perParcelCents * count, currency, stage: options.stage });
    } catch {
      response.status(502).json({ error: "Rates service unavailable" });
    }
  });

  return app;
};
