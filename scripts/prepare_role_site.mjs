// Build a role-specific Site from the runtime import graph. The public portal is a separate deployment.
import { build } from "esbuild";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const [role, destination] = process.argv.slice(2);
if (!["learner", "instructor", "admin"].includes(role) || !destination || !path.isAbsolute(destination)) {
  throw Error("Usage: node scripts/prepare_role_site.mjs <learner|instructor|admin> <absolute registered Site checkout>");
}
const hosting = JSON.parse(await readFile(path.join(destination, ".openai/hosting.json"), "utf8"));
if (!hosting.project_id || hosting.d1 !== "DB" || hosting.static) throw Error("A registered D1-backed role Site is required.");
const entry = 'import { createRoleWorker } from "./role-app/worker.mjs";\nexport default createRoleWorker(' + JSON.stringify(role) + ');\n';
const result = await build({
  stdin: { contents: entry, resolveDir: root, sourcefile: "entry.mjs" },
  absWorkingDir:root, bundle:true, format:"esm", platform:"browser", target:"es2022", metafile:true, write:false,
});
for (const input of Object.keys(result.metafile.inputs)) {
  if (input === "entry.mjs") continue;
  if (!(input.startsWith("role-app/") || input.startsWith("app/portal/") || input === "app/lib/public-practice.ts" || input === "app/data/public-practice-questions.json")) {
    throw Error("Unexpected role server dependency: " + input);
  }
  const output = path.join(destination,input);
  await mkdir(path.dirname(output),{recursive:true});
  await cp(path.join(root,input),output);
}
const put = (filename,content) => writeFile(path.join(destination, filename),content);
await cp(path.join(root, "role-app/hosting/drizzle"), path.join(destination, "drizzle"), {recursive:true});
await mkdir(path.join(destination,"db"),{recursive:true});
await cp(path.join(root,"role-app/hosting/schema.ts"),path.join(destination,"db/schema.ts"));
await put("drizzle.config.mjs",'export default {dialect:"sqlite",schema:"./db/schema.ts",out:"./drizzle"};\n');
await put("entry.mjs",entry);
await put(".gitignore","node_modules/\ndist/\n.wrangler/\n");
await put("package.json",JSON.stringify({
  name:"ico-"+role,private:true,type:"module",
  scripts:{build:"node build.mjs","db:generate":"drizzle-kit generate --config drizzle.config.mjs"},
  devDependencies:{esbuild:"0.28.2","drizzle-kit":"0.31.10","drizzle-orm":"0.45.2"},
},null,2)+"\n");
await put("build.mjs",'import { build } from "esbuild";\nawait build({entryPoints:["entry.mjs"],bundle:true,format:"esm",platform:"browser",target:"es2022",outfile:"dist/server/index.js"});\n');
await mkdir(path.join(destination,"dist/server"),{recursive:true});
await put("dist/server/index.js", result.outputFiles[0].contents);
console.log(role+" Worker ready, "+Object.keys(result.metafile.inputs).length+" inputs.");
