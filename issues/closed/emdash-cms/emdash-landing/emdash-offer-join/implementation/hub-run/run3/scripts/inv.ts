import { inventory } from "./cf";
console.log(JSON.stringify({ at: new Date().toISOString(), ...(await inventory()) }, null, 2));
