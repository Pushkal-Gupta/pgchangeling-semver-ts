// 100,000 compare() calls in Node on the pairs in pairs.json (cycled), best of 5.
import { readFileSync } from "node:fs";
import { compare } from "../semver-ts/dist/index.js";

const pairs = JSON.parse(readFileSync(new URL("./pairs.json", import.meta.url), "utf8"));
const N = 100_000;
const calls = Array.from({ length: N }, (_, i) => pairs[i % pairs.length]);
let sink = 0;
const run = () => { for (const [a, b] of calls) sink += compare(a, b); };
run(); // warm up
let best = Infinity;
for (let r = 0; r < 5; r++) {
  const t0 = performance.now();
  run();
  best = Math.min(best, performance.now() - t0);
}
console.log(`node ${process.version} compare: ${best.toFixed(1)} ms for ${N} calls (best of 5, after one warm-up run) (checksum ${sink})`);
