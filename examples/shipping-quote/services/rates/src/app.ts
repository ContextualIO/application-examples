import express from "express";

import { calculateRate } from "./rates.ts";

export const createApp = (baseCents: number, stage: string) => {
  const app = express();

  app.get("/v1/rates", (request, response) => {
    const { postalCode } = request.query;
    if (typeof postalCode !== "string" || !/^\d{5}$/.test(postalCode)) {
      return response.status(400).json({ error: "postalCode must contain five digits" });
    }

    response.json({ ...calculateRate(postalCode, baseCents), stage });
  });

  return app;
};
