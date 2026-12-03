import { Contextual, type RecordEdit } from "@contextual-io/sdk";
import type { connectionFromWorkerEnv } from "@contextual-io/sdk/env";

import {
  ACTIVE_STATUSES,
  ServiceRequestSchema,
  type RequestStatus,
  type ServiceRequest,
  type ServiceRequestRecord,
} from "./rules.ts";

type ConnectionConfig = ReturnType<typeof connectionFromWorkerEnv>;

export type RequestStore = {
  list: (filter: { requesterEmail?: string; status?: RequestStatus }) => Promise<ServiceRequestRecord[]>;
  countActive: (requesterEmail: string, limit: number) => Promise<number>;
  get: (id: string) => Promise<ServiceRequestRecord>;
  create: (input: Omit<ServiceRequest, "id">) => Promise<ServiceRequestRecord>;
  update: (
    id: string,
    changes: { status: RequestStatus; response?: string; handledBy?: string },
    ifHashMatch?: string,
  ) => Promise<ServiceRequestRecord>;
};

const toRecord = (data: unknown, hash?: string): ServiceRequestRecord => ({
  ...ServiceRequestSchema.parse(data),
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

export const createRequestStore = (connection: ConnectionConfig, requestType: string): RequestStore => {
  const requests = new Contextual({ ...connection, objects: [requestType] }).object(requestType);

  return {
    list: async ({ requesterEmail, status }) => {
      const exactSearch = {
        ...(requesterEmail ? { requesterEmail } : {}),
        ...(status ? { status } : {}),
      };
      const items = await listAllPages((pageToken) =>
        requests.list({
          pageSize: 100,
          pageToken,
          ...(Object.keys(exactSearch).length > 0 ? { exactSearch } : {}),
        }),
      );
      return items.map((item) => toRecord(item.data, item.metadata.hash));
    },

    // One exact query per active status, each capped at the limit, so closed requests never crowd out open ones.
    countActive: async (requesterEmail, limit) => {
      const pages = await Promise.all(
        ACTIVE_STATUSES.map((status) => requests.list({ pageSize: limit, exactSearch: { requesterEmail, status } })),
      );
      return pages.reduce((count, page) => count + page.items.length, 0);
    },

    get: async (id) => {
      const result = await requests.get(id);
      return toRecord(result.data, result.metadata.hash);
    },

    create: async (input) => {
      const result = await requests.create(input);
      return toRecord(result.data, result.metadata.hash);
    },

    update: async (id, changes, ifHashMatch) => {
      const edits: RecordEdit[] = [{ op: "set", path: ["status"], value: changes.status }];
      if (changes.response !== undefined) {
        edits.push({ op: "set", path: ["response"], value: changes.response });
      }
      if (changes.handledBy !== undefined) {
        edits.push({ op: "set", path: ["handledBy"], value: changes.handledBy });
      }
      const result = await requests.patch(id, edits, ifHashMatch ? { ifHashMatch } : undefined);
      return toRecord(result.data, result.metadata.hash);
    },
  };
};
