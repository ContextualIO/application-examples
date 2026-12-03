import { readFileSync } from "node:fs";

import { Contextual } from "@contextual-io/sdk";
import { connectionFromWorkerEnv } from "@contextual-io/sdk/env";
import { z } from "zod";

const EquipmentClassSchema = z.object({
  id: z.string(),
  name: z.string(),
  inspectionIntervalDays: z.number().int().positive(),
});

const EquipmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  classId: z.string().optional(),
});

type EquipmentClass = z.infer<typeof EquipmentClassSchema>;
type Equipment = z.infer<typeof EquipmentSchema>;

export type Catalog = {
  listClasses: () => Promise<EquipmentClass[]>;
  listEquipment: () => Promise<Equipment[]>;
};

type RecordPage = { items: { data: unknown }[]; nextPageToken?: string };

const listRecords = async <T>(
  requestPage: (pageToken?: string) => Promise<RecordPage>,
  parse: (data: unknown) => T,
): Promise<T[]> => {
  const items: T[] = [];
  const seenTokens = new Set<string>();
  let pageToken: string | undefined;
  do {
    const page = await requestPage(pageToken);
    items.push(...page.items.map((item) => parse(item.data)));
    pageToken = page.nextPageToken;
    if (pageToken && seenTokens.has(pageToken)) {
      throw new Error("The catalog API returned a repeated page token");
    }
    if (pageToken) seenTokens.add(pageToken);
  } while (pageToken);
  return items;
};

export const createCatalog = (env: NodeJS.ProcessEnv, fixtures: boolean): Catalog => {
  if (fixtures) {
    const classes = readFileSync(new URL("../../../data/equipment-classes.jsonl", import.meta.url), "utf8")
      .trim()
      .split("\n")
      .map((line) => EquipmentClassSchema.parse(JSON.parse(line)));
    return {
      listClasses: async () => classes,
      listEquipment: async () => [
        { id: "sample-pump", name: "Sample pump", classId: "pump" },
        { id: "sample-unclassified", name: "Sample unclassified asset" },
      ],
    };
  }

  const equipmentType = env.EQUIPMENT_TYPE ?? "example-equipment";
  const classType = env.EQUIPMENT_CLASS_TYPE ?? "example-equipment-class";
  const sdk = new Contextual({
    ...connectionFromWorkerEnv(env),
    objects: [equipmentType, classType],
  });
  const equipment = sdk.object(equipmentType);
  const classes = sdk.object(classType);

  return {
    listClasses: () => listRecords(
      (pageToken) => classes.list({ pageSize: 100, pageToken }),
      (record) => EquipmentClassSchema.parse(record),
    ),
    listEquipment: () => listRecords(
      (pageToken) => equipment.list({ pageSize: 100, pageToken }),
      (record) => EquipmentSchema.parse(record),
    ),
  };
};
