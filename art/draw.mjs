// node draw.mjs   draws every picture at full quality, a few side by side (about 3 minutes, uses the graphics card)
import { spawn } from "node:child_process";
const run = (...a) => new Promise((ok, no) => spawn("node", a, { cwd: import.meta.dirname, stdio: "inherit" }).on("exit", (c) => (c ? no(Error(a.join(" "))) : ok())));
const q = ["draw-car.mjs", "4", "160"];
await Promise.all([
  run(...q, "petrol:0:0", "metal:0:0"),
  run(...q, "petrol:1:0", "primer:0:0", "shine:0:0"),
  run(...q, "amber:1:0", "petrol:0:0:1"),
  run(...q, "petrol:0:1", "gun", "sander").then(() => run("draw-maps.mjs")),
]);
