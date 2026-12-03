import { Contextual, isContextualError, type RecordEdit } from "@contextual-io/sdk";
import type { connectionFromWorkerEnv } from "@contextual-io/sdk/env";

import {
  CategorySchema,
  WorkOrderSchema,
  type Category,
  type Priority,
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
