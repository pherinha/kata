import limits from "../../../_data/whatsappLimits.json";
import { createRepo } from "./repo.js";
import { idbAdapter } from "./idb-adapter.js";
export const repo = createRepo(idbAdapter(), { limits });
