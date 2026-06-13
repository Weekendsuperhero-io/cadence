/**
 * Loads the repo-root `.env.local` as a side effect. Imported FIRST by index.ts — there is no
 * Next.js here to read env files, so we do it ourselves before the engine (or its lazy Anthropic
 * client) ever needs ANTHROPIC_API_KEY / NEXT_PUBLIC_SAFE_MODE.
 *
 * dotenv does not override variables already present in the environment, so a parent process
 * (e.g. the smoke test) can still force NEXT_PUBLIC_SAFE_MODE without being clobbered.
 */
import { config as loadEnv } from "dotenv";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
// quiet: true is REQUIRED — dotenv's startup "tip" uses console.log (stdout), which would
// corrupt the JSON-RPC channel of this stdio MCP server. stdout must carry protocol bytes only.
loadEnv({ path: resolve(HERE, "../../.env.local"), quiet: true });

// cadence-mcp is a local stdio server (no Vercel 60s limit). Give the Opus agents room so larger,
// real-world inputs don't get cut off at the web app's 25s/28s ceiling. .env.local can override.
if (!process.env.CADENCE_AGENT_TIMEOUT_MS) process.env.CADENCE_AGENT_TIMEOUT_MS = "90000";
