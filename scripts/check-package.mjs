import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const temporary = mkdtempSync(join(tmpdir(), "interval-overlap-package-"));
const require = createRequire(import.meta.url);
const npmCli = process.env.npm_execpath;

function npm(args, cwd) {
  assert.ok(npmCli, "Run this check with npm run check:package.");
  return execFileSync(process.execPath, [npmCli, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}

function filesAt(directory, prefix = "") {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory()
      ? filesAt(join(directory, entry.name), `${prefix}${entry.name}/`)
      : [`${prefix}${entry.name}`]);
}

try {
  // Do not build here: npm pack must produce a complete package on its own.
  process.stdout.write(npm(["pack", "--pack-destination", temporary], root));
  const archives = readdirSync(temporary).filter(name => name.endsWith(".tgz"));
  assert.equal(archives.length, 1, "Expected one packed archive.");
  const requiredFiles = [
    "package.json", "README.md", "README.ko.md", "CHANGELOG.md",
    "dist/index.js", "dist/index.mjs", "dist/index.d.ts", "dist/index.d.mts",
  ];
  const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

  const consumer = join(temporary, "consumer");
  mkdirSync(consumer);
  writeFileSync(join(consumer, "package.json"), JSON.stringify({ name: "package-check", private: true }));
  npm([
    "install", "--ignore-scripts", "--no-audit", "--no-fund", "--package-lock=false",
    join(temporary, archives[0]),
  ], consumer);
  const packageRoot = join(consumer, "node_modules/interval-overlap");
  assert.deepEqual(filesAt(packageRoot).sort(), requiredFiles.sort());
  const installed = JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8"));
  assert.equal(installed.version, manifest.version);

  writeFileSync(join(consumer, "check.cjs"), `
const assert = require("node:assert/strict");
module.exports = ({ IntervalOverlap }) => {
  const a = { id: "", begin: 0, end: 2 };
  const b = { id: "__proto__", begin: 1, end: 4 };
  const c = { id: "c", begin: 3, end: 5 };
  const intervals = new IntervalOverlap([a, b, c]);
  assert.deepEqual(intervals.findConnectedIntervals(""), [a, b, c]);
  assert.deepEqual(intervals.findIntervalsInRange(0, 1), [a]);
  assert.deepEqual(intervals.findOverlappingIntervals(""), [a, b, c]);
  assert.throws(() => intervals.findIntervalsInRange(1, 1), RangeError);
  const date = { id: "date", begin: new Date(0), end: new Date(10) };
  const dates = new IntervalOverlap([date]);
  date.begin.setTime(100);
  assert.equal(dates.findIntervalsInRange(new Date(0), new Date(5))[0].begin.getTime(), 0);
};
`);
  writeFileSync(join(consumer, "consumer.cjs"), `
require("./check.cjs")(require("interval-overlap"));
`);
  writeFileSync(join(consumer, "consumer.mjs"), `
import * as entry from "interval-overlap";
import * as esm from "interval-overlap/dist/index.mjs";
import check from "./check.cjs";
check(entry);
check(esm);
`);
  for (const filename of ["consumer.cjs", "consumer.mjs"]) {
    execFileSync(process.execPath, [filename], { cwd: consumer, stdio: "inherit" });
  }

  const types = `
import { IntervalOverlap, type Interval } from "interval-overlap";
const numbers = new IntervalOverlap([]);
numbers.addInterval({ id: "a", begin: 0, end: 2 });
const result: Interval<number>[] = numbers.findConnectedIntervals("a");
// @ts-expect-error Numeric collections reject Date query bounds.
numbers.findIntervalsInRange(new Date(0), new Date(2));
const dates = new IntervalOverlap<Date, { label: string }>([]);
dates.addInterval({ id: "date", begin: new Date(0), end: new Date(2), label: "meeting" });
const label: string = dates.values()[0].label;
// @ts-expect-error Date collections reject numeric query bounds.
dates.findIntervalsInRange(0, 2);
// @ts-expect-error Additional fields remain required.
dates.addInterval({ id: "missing", begin: new Date(0), end: new Date(2) });
`;
  writeFileSync(join(consumer, "types.cts"), types);
  writeFileSync(join(consumer, "types.mts"), types + `
import { IntervalOverlap as ESMIntervalOverlap } from "interval-overlap/dist/index.mjs";
const esm = new ESMIntervalOverlap([]);
esm.addInterval({ id: "esm", begin: 0, end: 2 });
// @ts-expect-error ESM declarations also enforce numeric query bounds.
esm.findIntervalsInRange(new Date(0), new Date(2));
`);
  execFileSync(process.execPath, [
    require.resolve("typescript/bin/tsc"), "--noEmit", "--strict",
    "--target", "ES2020", "--module", "NodeNext", "--moduleResolution", "NodeNext",
    "types.cts", "types.mts",
  ], { cwd: consumer, stdio: "inherit" });
  console.log(`Package ${manifest.version}: files, installation, CJS, ESM, and TypeScript checks passed.`);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
