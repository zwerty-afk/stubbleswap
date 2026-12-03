import type { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

export async function applyDemoSchema(pg:PGlite){
    await pg.exec(`
      CREATE SCHEMA IF NOT EXISTS demo_meta;
      CREATE TABLE IF NOT EXISTS demo_meta.migrations (name text primary key);
      CREATE TABLE IF NOT EXISTS demo_meta.sample_profiles (id uuid primary key);
    `);
    const {rows}=await pg.query<{name:string}>("SELECT name FROM demo_meta.migrations");
    if(rows.length===0){
      await pg.transaction(async tx=>{
        await tx.exec(`
          CREATE SCHEMA auth;
          CREATE TABLE auth.users(id uuid PRIMARY KEY,raw_user_meta_data jsonb);
          CREATE ROLE anon;
          CREATE ROLE authenticated;
          CREATE ROLE service_role;
          CREATE PUBLICATION supabase_realtime;
          CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
            SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid
          $$;
          GRANT USAGE ON SCHEMA auth TO authenticated;
        `);
        await tx.query("INSERT INTO demo_meta.migrations VALUES ('auth')");
      });
    }
    const folder=join(process.cwd(),"supabase","migrations");
    const applied=new Set(rows.map(row=>row.name));
    for(const file of (await readdir(folder)).filter(name=>name.endsWith(".sql")).sort()){
      if(applied.has(file))continue;
      const sql=await readFile(join(folder,file),"utf8");
      await pg.transaction(async tx=>{
        await tx.exec(sql.replace(/^begin;\s*/i,"").replace(/\s*commit;\s*$/i,""));
        await tx.query("INSERT INTO demo_meta.migrations VALUES ($1)",[file]);
      });
    }
}
