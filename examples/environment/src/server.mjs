import { timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const send = (response, status, body) => {
  response.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  response.end(body);
};

export const createEnvironmentServer = ({ title, accessKey }) => {
  if (!accessKey || !accessKey.trim()) throw new Error("DEMO_ACCESS_KEY is required");
  const expected = Buffer.from(`Bearer ${accessKey}`);

  return createServer((request, response) => {
    if (request.method !== "GET") return send(response, 405, "Method not allowed");
    if (request.url === "/healthz") return send(response, 200, "OK");
    if (request.url !== "/") return send(response, 404, "Not found");

    const supplied = Buffer.from(request.headers.authorization ?? "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return send(response, 401, "Demo key required");
    }
    return send(response, 200, title);
  });
};

if (import.meta.main) {
  createEnvironmentServer({
    title: process.env.DEMO_TITLE ?? "Environment demo",
    accessKey: process.env.DEMO_ACCESS_KEY,
  }).listen(Number(process.env.PORT ?? 8080), process.env.HOST ?? "127.0.0.1");
}
