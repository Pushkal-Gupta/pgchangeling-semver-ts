// JSON-lines adapter for replaying a recorded tape (see protocol.ts for the format).

import { createInterface } from "node:readline";
import { answer } from "./protocol.js";

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  if (line.trim() === "") return;
  process.stdout.write(answer(line) + "\n");
});
