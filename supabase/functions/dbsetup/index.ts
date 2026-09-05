import { SCHEMA_B64 } from "./schema.ts";
import postgres from "https://deno.land/x/postgresjs@v3.4.4/mod.js";

Deno.serve(async (req) => {
  let only: number[] | null = null;
  try { const b = await req.json(); if (Array.isArray(b?.indices)) only = b.indices; } catch (_) {}
  const stmts: string[] = JSON.parse(
    new TextDecoder().decode(Uint8Array.from(atob(SCHEMA_B64), (c) => c.charCodeAt(0))),
  );
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  const errors: { i: number; stmt: string; error: string }[] = [];
  let ok = 0;
  try {
    const idxs = only ?? stmts.map((_, i) => i);
    for (const i of idxs) {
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
