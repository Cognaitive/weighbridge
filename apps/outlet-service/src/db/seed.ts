import { ensureSchema } from "./migrate.js";
import { seedIfEmpty } from "./seed-runtime.js";

ensureSchema();
seedIfEmpty();
console.log("Seed complete.");