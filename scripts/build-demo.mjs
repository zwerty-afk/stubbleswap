import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { postgis } from "@electric-sql/pglite-postgis";
import { applyDemoSchema } from "../lib/demo-schema.ts";
import { demoNames } from "../lib/demo-personas.ts";
import { queryDemoWorkspace } from "../lib/demo-read.ts";
import { seedDemoWorkspace } from "../lib/demo-seed.ts";
import { captureDemoState, restoreDemoState } from "../lib/demo-state.ts";

const pg = await PGlite.create("memory://", { extensions: { postgis } });
const builtAt = Date.now();
try {
  await applyDemoSchema(pg);
  const roles = {};
  for (const [role, name] of Object.entries(demoNames)) {
    const member = { id: randomUUID(), name, role };
    roles[role] = await pg.transaction(async (tx) => {
      await restoreDemoState(tx);
      await seedDemoWorkspace(tx, member);
      await tx.exec("set local role authenticated");
      await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [member.id]);
      const workspace = await queryDemoWorkspace(tx, member);
      await tx.exec("reset role");
      return { ...await captureDemoState(tx), workspace };
    });
  }
  await mkdir("demo", { recursive: true });
  await writeFile("demo/templates.json", JSON.stringify({ builtAt, roles }));
} finally { await pg.close(); }
