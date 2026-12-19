import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("application rules depend on ports and domain only", () => {
  for (const name of ["domain","application","practice","practice-coach","attempts","study"]) {
    const source = readFileSync(new URL("../"+name+".mjs", import.meta.url), "utf8");
    const imports = [...source.matchAll(/(?:import|export)[^;]*?from\s+['"]([^'"]+)['"]/g)].map(match=>match[1]);
    for (const target of imports) assert.ok(["./domain.mjs","./practice.mjs"].includes(target), name+" imports "+target);
    assert.doesNotMatch(source, /\b(?:fetch\(|db\.prepare\(|new Request\(|new Response\(|process\.env\b)/);
  }
});
