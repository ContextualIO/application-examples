import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

import { Contextual, ContextualError, isContextualError, type RecordEdit } from "@contextual-io/sdk";
import type { connectionFromWorkerEnv } from "@contextual-io/sdk/env";

import {
  CategorySchema,
  WorkOrderSchema,
  type Category,
  type Priority,
  type WorkOrder,
  type WorkOrderRecord,
  type WorkOrderStatus,
} from "./rules.ts";

type ConnectionConfig = ReturnType<typeof connectionFromWorkerEnv>;

export type WorkOrderStore = {
  listCategories: () => Promise<Category[]>;
  getCategory: (id: string) => Promise<Category | undefined>;
  listWorkOrders: (status?: WorkOrderStatus) => Promise<WorkOrderRecord[]>;
  getWorkOrder: (id: string) => Promise<WorkOrderRecord>;
  createWorkOrder: (input: {
    title: string;
    assetName: string;
    categoryId: string;
    priority: Priority;
    status: WorkOrderStatus;
    assignedTo?: string;
    notes?: string;
  }) => Promise<WorkOrderRecord>;
  patchWorkOrder: (
    id: string,
    changes: { status?: WorkOrderStatus; assignedTo?: string; notes?: string },
    ifHashMatch?: string,
  ) => Promise<WorkOrderRecord>;
};

const toWorkOrderRecord = (data: unknown, hash?: string): WorkOrderRecord => ({
  ...WorkOrderSchema.parse(data),
  ...(hash ? { hash } : {}),
});

const listAllPages = async <Item>(
  requestPage: (pageToken?: string) => Promise<{ items: Item[]; nextPageToken?: string }>,
): Promise<Item[]> => {
  const items: Item[] = [];
  const seenTokens = new Set<string>();
  let pageToken: string | undefined;
  do {
    const page = await requestPage(pageToken);
    items.push(...page.items);
    pageToken = page.nextPageToken;
    if (pageToken && seenTokens.has(pageToken)) {
      throw new Error("The Object API returned a repeated page token");
    }
    if (pageToken) seenTokens.add(pageToken);
  } while (pageToken);
  return items;
};

const fixtureHash = (id: string, version: number): string => `${id}-v${version}`;

const defaultFixtureWorkOrders: readonly WorkOrder[] = [
  {
    id: "fixture-wo-1",
    title: "Replace worn drive belt",
    assetName: "Air handler 2",
    categoryId: "hvac",
    priority: "medium",
    status: "open",
    notes: "Belt slip noticed during routine walkthrough.",
  },
  {
    id: "fixture-wo-2",
    title: "Inspect breaker panel overheating",
    assetName: "Main switchboard B",
    categoryId: "electrical",
    priority: "high",
    status: "in-progress",
    assignedTo: "Field crew A",
  },
];

export const createFixtureWorkOrderStore = (): WorkOrderStore => {
  const categories = readFileSync(new URL("../../../data/work-order-categories.jsonl", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => CategorySchema.parse(JSON.parse(line)));

  const records = new Map<string, { record: WorkOrder; version: number }>(
    defaultFixtureWorkOrders.map((record) => [record.id, { record: { ...record }, version: 1 }]),
  );

  const snapshot = (entry: { record: WorkOrder; version: number }): WorkOrderRecord => ({
    ...entry.record,
    hash: fixtureHash(entry.record.id, entry.version),
  });

  return {
    listCategories: async () => categories.map((category) => ({ ...category })),

    getCategory: async (id) => {
      const found = categories.find((category) => category.id === id);
      return found ? { ...found } : undefined;
    },

    listWorkOrders: async (status) => {
      const items = [...records.values()].map(snapshot);
      return status ? items.filter((item) => item.status === status) : items;
    },

    getWorkOrder: async (id) => {
      const entry = records.get(id);
      if (!entry) {
        throw new ContextualError("not-found", `Work order "${id}" was not found.`);
      }
      return snapshot(entry);
    },

    createWorkOrder: async (input) => {
      const record = WorkOrderSchema.parse({ id: randomUUID(), ...input });
      const entry = { record, version: 1 };
      records.set(record.id, entry);
      return snapshot(entry);
    },

    patchWorkOrder: async (id, changes, ifHashMatch) => {
      const entry = records.get(id);
      if (!entry) {
        throw new ContextualError("not-found", `Work order "${id}" was not found.`);
      }
      if (ifHashMatch && ifHashMatch !== fixtureHash(id, entry.version)) {
        throw new ContextualError("conflict", `Work order "${id}" changed before this update.`);
      }
      const nextRecord = WorkOrderSchema.parse({
        ...entry.record,
        ...(changes.status !== undefined && { status: changes.status }),
        ...(changes.assignedTo !== undefined && { assignedTo: changes.assignedTo }),
        ...(changes.notes !== undefined && { notes: changes.notes }),
      });
      const nextEntry = { record: nextRecord, version: entry.version + 1 };
      records.set(id, nextEntry);
      return snapshot(nextEntry);
    },
  };
};

export const createWorkOrderStore = (
  connection: ConnectionConfig,
  types: { categoryType: string; workOrderType: string },
): WorkOrderStore => {
  const client = new Contextual({
    ...connection,
    objects: [types.categoryType, types.workOrderType],
  });

  const categories = client.object(types.categoryType);
  const workOrders = client.object(types.workOrderType);

  return {
    listCategories: async () => {
      const items = await listAllPages((pageToken) => categories.list({ pageSize: 100, pageToken }));
      return items.map((item) => CategorySchema.parse(item.data));
    },

    getCategory: async (id) => {
      try {
        const result = await categories.get(id);
        return CategorySchema.parse(result.data);
      } catch (error) {
        if (isContextualError(error) && error.code === "not-found") return undefined;
        throw error;
      }
    },

    listWorkOrders: async (status) => {
      const items = await listAllPages((pageToken) =>
        workOrders.list({
          pageSize: 100,
          pageToken,
          ...(status ? { exactSearch: { status } } : {}),
        }),
      );
      return items.map((item) => toWorkOrderRecord(item.data, item.metadata.hash));
    },

    getWorkOrder: async (id) => {
      const result = await workOrders.get(id);
      return toWorkOrderRecord(result.data, result.metadata.hash);
    },

    createWorkOrder: async (input) => {
      const result = await workOrders.create(input);
      return toWorkOrderRecord(result.data, result.metadata.hash);
    },

    patchWorkOrder: async (id, changes, ifHashMatch) => {
      const edits: RecordEdit[] = [];
      if (changes.status !== undefined) {
        edits.push({ op: "set", path: ["status"], value: changes.status });
      }
      if (changes.assignedTo !== undefined) {
        edits.push({ op: "set", path: ["assignedTo"], value: changes.assignedTo });
      }
      if (changes.notes !== undefined) {
        edits.push({ op: "set", path: ["notes"], value: changes.notes });
      }
      const result = await workOrders.patch(
        id,
        edits,
        ifHashMatch ? { ifHashMatch } : undefined,
      );
      return toWorkOrderRecord(result.data, result.metadata.hash);
    },
  };
};
