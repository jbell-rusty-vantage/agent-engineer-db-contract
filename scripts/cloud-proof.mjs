#!/usr/bin/env node
// Explicit disposable integration test. Start this proof before loading a seed.
import { isAbsolute } from "node:path";
import { parseArgs } from "node:util";
import { check, edition, Refusal, requirePin } from "./cloud/pins.mjs";
import { runSeed } from "./cloud/seed.mjs";

async function prove() {
  const path = { type: "string" };
  const { values } = parseArgs({ options: { "mc-root": path, "ks-root": path, state: path } });
  const { state } = values;
  requirePin(values["mc-root"] && values["ks-root"] && isAbsolute(state ?? ""), "USAGE");
  const pins = check({ mc: values["mc-root"], ks: values["ks-root"], installed: true });
  const before = { ...pins, seed: edition("quota-v1") };
  const steps = [];
  async function refuse(input, code) {
    try {
      await runSeed(state, input, true);
    } catch (error) {
      if (!(error instanceof Refusal) || error.message !== code) throw error;
      steps.push({ refused: code });
      return;
    }
    throw new Refusal("EXPECTED_REFUSAL");
  }
  const load = async (input, expected) => {
    const result = await runSeed(state, input, true);
    requirePin(result.inserted === expected && result.changed === (expected !== 0), "UNEXPECTED_SEED_CHANGE");
    steps.push({ edition: input.seed.id, digest: input.seed.digest, inserted: result.inserted });
  };
  await refuse({ ...pins, release: { ...pins.release, version: "0.0.0" } }, "DATABASE_RELEASE_MISMATCH");
  await refuse({ ...pins, migrations: pins.migrations.slice(1) }, "KS_LEDGER_MISMATCH");
  await load(before, 1);
  await load(before, 0);
  await load(pins, 1);
  await load(pins, 0);
  await refuse(before, "SEED_CONFLICT");
  const read = await runSeed(state, pins, false);
  requirePin(read.rows === 2 && read.scopedReadback && read.wrongTenantRows === 0, "READBACK_MISMATCH");
  console.log(JSON.stringify({ ok: true, steps, read }));
}

prove().catch(error => {
  console.log(JSON.stringify({ ok: false, code: error instanceof Refusal ? error.message : "CLOUD_PROOF_FAILED" }));
  process.exitCode = 2;
});
