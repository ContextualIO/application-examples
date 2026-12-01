import { createServer } from "node:http";

const checksByEquipment = new Map([
  ["forklift", ["Record brake condition", "Record fork condition"]],
  ["conveyor", ["Record belt condition", "Record guard condition"]],
]);

export const checklistServer = () => createServer((request, response) => {
  const url = URL.parse(request.url, "http://localhost");
  if (request.method !== "GET" || url?.pathname !== "/checklist") {
    response.writeHead(404).end();
    return;
  }

  const checks = checksByEquipment.get(url.searchParams.get("equipment"));
  if (!checks) {
    response.writeHead(400).end();
    return;
  }
  response.writeHead(200, { "content-type": "application/json" });
  response.end(JSON.stringify({ checks }));
});

if (import.meta.main) {
  checklistServer().listen(Number(process.env.PORT ?? 8081), "0.0.0.0");
}
