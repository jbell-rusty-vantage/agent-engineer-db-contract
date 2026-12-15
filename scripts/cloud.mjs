#!/usr/bin/env node
// Synthetic task only. Never echo arguments, target descriptions, stderr or secrets.
import { parseArgs } from "node:util";
import { isAbsolute } from "node:path";
import { check, Refusal, requirePin } from "./cloud/pins.mjs";

const help = [
  "node scripts/cloud.mjs check --mc-root PATH --ks-root PATH [--installed]",
  "node scripts/cloud.mjs seed|verify --mc-root PATH --ks-root PATH --state ABS [--edition quota-v1|quota-v2]",
  "Use the BellLabs launcher for provisioning. No remote target or DSN arguments.",
].join("\n");

async function main() {
  const string = { type: "string" };
  const { values, positionals } = parseArgs({ allowPositionals: true, strict: true, options: {
    "mc-root": string, "ks-root": string, state: string, edition: string,
    installed: { type: "boolean" }, help: { type: "boolean" },
  } });
  if (values.help) return console.log(help);
  const [action] = positionals;
  requirePin(positionals.length === 1 && ["check", "seed", "verify"].includes(action)
    && values["mc-root"] && values["ks-root"] && (action === "check" || isAbsolute(values.state ?? "")), "USAGE");
  const pins = check({ mc: values["mc-root"], ks: values["ks-root"],
    selection: values.edition, installed: action !== "check" || Boolean(values.installed) });
  let live = {};
  if (action !== "check") {
    const { runSeed } = await import("./cloud/seed.mjs");
    live = await runSeed(values.state, pins, action === "seed");
  }
  console.log(JSON.stringify({ ok: true, action, ...pins.summary, ...live }));
}

main().catch(error => {
  const code = error instanceof Refusal ? error.message
    : error.code?.startsWith("ERR_PARSE_ARGS") ? "USAGE"
    : error.code === "ENOENT" ? "INPUT_MISSING" : "CLOUD_CHECK_FAILED";
  console.log(JSON.stringify({ ok: false, code }));
  process.exitCode = 2;
});
