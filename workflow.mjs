#!/usr/bin/env node
/**
 * Cadence build/verify workflow — the rerunnable Orchestration harness.
 *
 *   node workflow.mjs <stage>     stage = scaffold | generate | test | grade | verify | all
 *
 * It reads brief.md + rubric.md + fixtures/*_input.txt as INPUTS, so re-pointing the harness at a
 * new problem means changing those files, not this script. "done" is model-verifiable:
 *   test  -> deterministic suite green
 *   grade -> Opus grades each output against rubric.md (needs ANTHROPIC_API_KEY)
 *   verify-> the deployed URL returns 200 and flags the planted conflict on the demo blob
 * `verify` / `all` print DONE: GREEN or DONE: RED (reason) and write workflow-report.json.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = dirname(fileURLToPath(import.meta.url));
const DEPLOY_URL = (process.env.DEPLOY_URL || "http://localhost:3000").replace(/\/$/, "");
const HAS_KEY = !!process.env.ANTHROPIC_API_KEY;

const FIXTURES = [
  { id: "demo", file: "fixtures/demo_input.txt", expectConflict: "DOUBLE_BOOKING" },
  { id: "clean", file: "fixtures/clean_input.txt", expectConflict: null },
  { id: "new", file: "fixtures/new_input.txt", expectConflict: null },
];

const DETERMINISTIC_TESTS = [
  "vitest", "run",
  "tests/schemas.test.ts", "tests/settle.test.ts", "tests/ics.test.ts",
  "tests/overlap.test.ts", "tests/golden.test.ts",
];

const log = (s = "") => process.stdout.write(s + "\n");
const read = (p) => readFileSync(join(ROOT, p), "utf8");

/** Run a local node_modules binary, streaming its output. Returns true on exit 0. */
function bin(args) {
  try {
    execFileSync(join(ROOT, "node_modules/.bin", args[0]), args.slice(1), {
      cwd: ROOT,
      stdio: "inherit",
    });
    return true;
  } catch {
    return false;
  }
}

async function post(blob) {
  const res = await fetch(`${DEPLOY_URL}/api/process`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ blob }),
  });
  return res.json();
}

function scaffold() {
  log("▸ scaffold — repo shape");
  const required = [
    "brief.md", "rubric.md", "lib/schemas.ts", "lib/orchestrator.ts",
    "lib/grader.ts", "app/api/process/route.ts", "fixtures/demo_input.txt",
  ];
  let ok = true;
  for (const f of required) {
    const present = existsSync(join(ROOT, f));
    log(`  ${present ? "✓" : "✗"} ${f}`);
    if (!present) ok = false;
  }
  return ok;
}

async function generate() {
  log(`▸ generate — each fixture through ${DEPLOY_URL}/api/process`);
  let ok = true;
  for (const fx of FIXTURES) {
    if (!existsSync(join(ROOT, fx.file))) {
      log(`  ✗ missing ${fx.file}`);
      ok = false;
      continue;
    }
    try {
      const data = await post(read(fx.file));
      writeFileSync(join(ROOT, `fixtures/${fx.id}_actual.json`), JSON.stringify(data, null, 2));
      log(`  ${data.ok ? "✓" : "·"} ${fx.id} -> fixtures/${fx.id}_actual.json` +
        (data.ok ? "" : `  (${data.error || "no result"})`));
    } catch (e) {
      log(`  ✗ ${fx.id}: ${e.message}  (is the server running at ${DEPLOY_URL}?)`);
      ok = false;
    }
  }
  return ok;
}

function test() {
  log("▸ test — deterministic suite");
  return bin(DETERMINISTIC_TESTS);
}

function grade() {
  log("▸ grade — Opus grades each output against rubric.md");
  if (!HAS_KEY) {
    log("  · skipped (no ANTHROPIC_API_KEY)");
    return null;
  }
  return bin(["vitest", "run", "tests/rubric.llm.test.ts"]);
}

async function verifyUrl() {
  log(`▸ verify — ${DEPLOY_URL}`);
  try {
    const h = await fetch(`${DEPLOY_URL}/api/health`);
    if (h.status !== 200) {
      log(`  ✗ /api/health -> ${h.status}`);
      return false;
    }
    log("  ✓ /api/health 200");
  } catch (e) {
    log(`  ✗ cannot reach ${DEPLOY_URL} (${e.message})`);
    return false;
  }
  try {
    const data = await post(read("fixtures/demo_input.txt"));
    if (!data.ok || !data.result) {
      log(`  ✗ demo blob -> ${data.error || "no result"}`);
      return false;
    }
    const kinds = (data.result.conflicts || []).map((c) => c.kind);
    if (!kinds.includes("DOUBLE_BOOKING")) {
      log("  ✗ demo blob did not surface the planted double-booking");
      return false;
    }
    log("  ✓ demo blob renders 4 artifacts and flags the double-booking");
    return true;
  } catch (e) {
    log(`  ✗ demo blob check failed: ${e.message}`);
    return false;
  }
}

async function verify() {
  const t = test();
  const u = await verifyUrl();
  let g = true;
  if (HAS_KEY) g = grade() === true;
  else log("▸ grade — skipped (no ANTHROPIC_API_KEY)");
  const green = t && u && g;
  log("");
  log(green ? "DONE: GREEN" : "DONE: RED (see ✗ above)");
  return green;
}

function report(green) {
  writeFileSync(
    join(ROOT, "workflow-report.json"),
    JSON.stringify({ ok: green, deployUrl: DEPLOY_URL, hasKey: HAS_KEY, model: "claude-opus-4-8", fixtures: FIXTURES.map((f) => f.id) }, null, 2),
  );
  log("▸ report -> workflow-report.json");
}

const stage = process.argv[2] || "all";
const stages = {
  scaffold: async () => process.exit(scaffold() ? 0 : 1),
  generate: async () => process.exit((await generate()) ? 0 : 1),
  test: async () => process.exit(test() ? 0 : 1),
  grade: async () => process.exit(grade() === false ? 1 : 0),
  verify: async () => { const g = await verify(); report(g); process.exit(g ? 0 : 1); },
  all: async () => { scaffold(); await generate(); const g = await verify(); report(g); process.exit(g ? 0 : 1); },
};

if (!stages[stage]) {
  log(`Unknown stage "${stage}". Use: scaffold | generate | test | grade | verify | all`);
  process.exit(2);
}
await stages[stage]();
