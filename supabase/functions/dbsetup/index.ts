import { SCHEMA_B64 } from "./schema.ts";
import postgres from "https://deno.land/x/postgresjs@v3.4.4/mod.js";

Deno.serve(async () => {
  const stmts: string[] = JSON.parse(
    new TextDecoder().decode(Uint8Array.from(atob(SCHEMA_B64), (c) => c.charCodeAt(0))),
  );
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const errors: { i: number; stmt: string; error: string }[] = [];
  let ok = 0;
  try {
    for (let i = 0; i < stmts.length; i++) {
      try {
        await sql.unsafe(stmts[i]).simple();
        ok++;
      } catch (e) {
        errors.push({ i, stmt: stmts[i].slice(0, 120), error: String(e).slice(0, 200) });
      }
    }
    return new Response(JSON.stringify({ total: stmts.length, ok, failed: errors.length, errors }), {
      headers: { "content-type": "application/json" },
    });
  } finally {
    await sql.end();
  }
});
