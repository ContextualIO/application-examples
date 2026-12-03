import { checkCatalog } from "./check-catalog.ts";

const catalogUrl = process.env.CATALOG_URL?.trim() || "http://127.0.0.1:8080";
const { unclassified, stage } = await checkCatalog(catalogUrl, process.env.CATALOG_API_KEY);
if (unclassified.length === 0) {
  console.log(`All equipment is classified in ${stage}`);
} else {
  console.log(`${unclassified.length} unclassified equipment record(s) in ${stage}:`);
  for (const item of unclassified) console.log(`- ${item.name}`);
}
