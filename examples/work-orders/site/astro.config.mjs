import node from "@astrojs/node";
import react from "@astrojs/react";
import { defineConfig } from "astro/config";

import "./src/config/index.ts";

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  devToolbar: { enabled: false },
});
