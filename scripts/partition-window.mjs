// A diagnostic only. A changed partition window still fails the full byte check.
const monthly = /^      (normalized_event|raw_event|span)_(\d{4})(0[1-9]|1[0-2]): \{$/gm;
const tables = ["normalized_event", "raw_event", "span"];

function describe(types) {
  const windows = Object.fromEntries(tables.map(name => [name, []]));
  const normalized = types.replace(monthly, (_, name, year, month) => {
    windows[name].push(Number(year) * 12 + Number(month) - 1);
    return "      " + name + "_YYYYMM: {";
  });
  const expected = windows.span;
  if (expected.length !== 8 || !tables.every(name => windows[name].length === 8 &&
    windows[name].every((value, i) => value === expected[0] + i))) return null;
  const month = n => String(Math.floor(n / 12)) + String(n % 12 + 1).padStart(2, "0");
  return { normalized, range: month(expected[0]) + ".." + month(expected.at(-1)) };
}

export function partitionDrift(committed, generated) {
  const from = describe(committed), to = describe(generated);
  return from && to && from.range !== to.range && from.normalized === to.normalized
    ? { committed: from.range, generated: to.range } : null;
}
