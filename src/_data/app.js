import { readFileSync } from "node:fs";
export default { version: JSON.parse(readFileSync("package.json", "utf8")).version };
