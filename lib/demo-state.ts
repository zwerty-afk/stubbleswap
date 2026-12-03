import type { Transaction } from "@electric-sql/pglite";

import type { WorkspaceData } from "./workspace";

const tables = [
  "auth.users", "demo_meta.sample_profiles", "public.profiles", "public.fields",
  "public.listings", "public.requirements", "public.bids", "public.contracts",
  "public.pledges", "public.vehicles", "public.collections", "public.certificates",
  "public.audit_log", "public.payments", "public.payment_events", "public.notifications",
] as const;
type Table = typeof tables[number];
export type DemoState = Partial<Record<Table, unknown[]>> & { workspace?: WorkspaceData };

export async function captureDemoState(tx: Transaction): Promise<DemoState> {
  const expressions = tables.map((table) => `'${table}', coalesce((select jsonb_agg(to_jsonb(record)) from ${table} record), '[]'::jsonb)`);
  const { rows } = await tx.query<{ state: DemoState }>(`select jsonb_build_object(${expressions.join(", ")}) as state`);
  return rows[0].state;
}

export async function restoreDemoState(tx: Transaction, state?: DemoState) {
  await tx.exec(`truncate ${tables.join(", ")} restart identity`);
  if (!state) return;

  // The snapshot comes from this isolated demo database. Restore rows without
  // firing the profile or workflow triggers that created them originally.
  await tx.exec("set local session_replication_role = 'replica'");
  const { rows: columns } = await tx.query<{ name: Table; columns: string }>(`
    select namespace.nspname || '.' || relation.relname as name,
           string_agg(quote_ident(attribute.attname), ', ' order by attribute.attnum) as columns
    from pg_attribute attribute
    join pg_class relation on relation.oid = attribute.attrelid
    join pg_namespace namespace on namespace.oid = relation.relnamespace
    where namespace.nspname || '.' || relation.relname = any($1::text[])
      and attribute.attnum > 0 and not attribute.attisdropped and attribute.attgenerated = ''
    group by 1`, [tables]);
  const writable = new Map(columns.map((row) => [row.name, row.columns]));
  for (const table of tables) {
    const rows = state[table];
    if (!rows?.length) continue;
    const names = writable.get(table);
    if (!names) throw new Error("Demo state table is unavailable: " + table);
    await tx.query(`insert into ${table} (${names}) overriding system value
      select ${names} from jsonb_populate_recordset(null::${table}, $1::jsonb)`, [JSON.stringify(rows)]);
  }
  await tx.exec(`select setval(pg_get_serial_sequence('public.audit_log','id'), coalesce(max(id), 1), count(*) > 0)
    from public.audit_log; set local session_replication_role = 'origin'`);
}
