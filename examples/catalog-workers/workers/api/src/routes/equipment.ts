import { Router } from "express";

import type { Catalog } from "../catalog.ts";

export const equipmentRouter = (catalog: Catalog, stage: string) => {
  const router = Router();
  router.get("/equipment", async (_request, response) => {
    response.json({ stage, items: await catalog.listEquipment() });
  });
  router.get("/equipment-classes", async (_request, response) => {
    response.json({ stage, items: await catalog.listClasses() });
  });
  return router;
};
