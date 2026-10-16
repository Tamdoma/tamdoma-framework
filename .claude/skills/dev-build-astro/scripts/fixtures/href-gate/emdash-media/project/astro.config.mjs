import { defineConfig } from "astro/config";
import emdash from "emdash/astro";
export default defineConfig({ output: "server", integrations: [emdash({})] });
