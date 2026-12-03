import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { DemoState } from "./demo-state";
import { readDemoState, saveDemoState } from "./demo-storage";
import { ProviderError } from "./provider";
import type { Role, WorkspaceData } from "./workspace";
import { demoNames } from "./demo-personas";

type Member = WorkspaceData["member"];
type Template = DemoState & { workspace: WorkspaceData };
type Templates = { builtAt: number; roles: Record<Role, Template> };
let templates: Promise<Templates> | undefined;
const uuid = /[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}/gi;
const date = /^\d{4}-\d{2}-\d{2}(?:T.*)?$/;

function remap(value: unknown, id: (key: string) => string, shift: { elapsed: number; days: number }): unknown {
  if (typeof value === "string") {
    if (date.test(value)) {
      const time = Date.parse(value);
      if (Number.isFinite(time)) {
        if (value.length === 10) return new Date(time + shift.days).toISOString().slice(0, 10);
        return new Date(time + shift.elapsed).toISOString();
      }
    }
    return value.replace(uuid, id);
  }
  if (Array.isArray(value)) return value.map((item) => remap(item, id, shift));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key,item]) => [key, remap(item, id, shift)]));
  return value;
}

async function fresh(member: Member): Promise<Template> {
  templates ??= readFile(join(process.cwd(), "demo", "templates.json"), "utf8").then((raw) => JSON.parse(raw) as Templates)
    .catch((error) => { templates = undefined; throw error; });
  const { builtAt, roles } = await templates;
  const template = roles[member.role];
  const identities = new Map([[template.workspace.member.id, member.id]]);
  const id = (key: string) => {
    const known = identities.get(key);
    if (known) return known;
    const hash = createHash("sha256").update(member.id + key).digest("hex");
    const next = [hash.slice(0,8),hash.slice(8,12),"4"+hash.slice(13,16),"8"+hash.slice(17,20),hash.slice(20,32)].join("-");
    identities.set(key,next);
    return next;
  };
  const now = Date.now();
  const day = 86400000;
  const indiaDay = (time:number) => Math.floor((time + 19800000) / day);
  const result = remap(template,id,{elapsed:now-builtAt,days:(indiaDay(now)-indiaDay(builtAt))*day}) as Template;
  const name = member.name === "Demo visitor" ? demoNames[member.role] : member.name;
  result.workspace.member.name = name;
  const row = (result["public.profiles"] as {id:string;name:string}[]).find((profile) => profile.id === member.id);
  if(row)row.name = name;
  return result;
}

export async function getHostedDemo(member: Member) {
  const stored = await readDemoState(member.id);
  if (stored) return stored;
  const snapshot = await fresh(member);
  if (await saveDemoState(member.id, 0, snapshot)) return { version: 1, snapshot };
  const existing = await readDemoState(member.id);
  if (existing) return existing;
  throw new ProviderError("Demo workspace could not be opened. Please retry.", 503);
}
