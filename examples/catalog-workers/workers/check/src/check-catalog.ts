type Equipment = { id: string; name: string; classId?: string };

const isEquipment = (value: unknown): value is Equipment =>
  typeof value === "object" && value !== null &&
  "id" in value && typeof value.id === "string" &&
  "name" in value && typeof value.name === "string" &&
  (!("classId" in value) || typeof value.classId === "string");

const readList = async (origin: string, path: string, apiKey?: string) => {
  const response = await fetch(new URL(path, origin), {
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });
  if (!response.ok) throw new Error(`Catalog returned HTTP ${response.status} for ${path}`);
  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null ||
    !("items" in body) || !Array.isArray(body.items) || !body.items.every(isEquipment)) {
    throw new Error(`Catalog returned an invalid list for ${path}`);
  }
  const items: Equipment[] = body.items;
  return { items, stage: "stage" in body && typeof body.stage === "string" ? body.stage : "unknown" };
};

export const checkCatalog = async (origin: string, apiKey?: string) => {
  const [equipment, classes] = await Promise.all([
    readList(origin, "/v1/equipment", apiKey),
    readList(origin, "/v1/equipment-classes", apiKey),
  ]);
  const classIds = new Set(classes.items.map((item) => item.id));
  return {
    unclassified: equipment.items.filter((item) => !item.classId || !classIds.has(item.classId)),
    stage: equipment.stage,
  };
};
