import { SCHEMA_B64 } from "./schema.ts";
import postgres from "https://deno.land/x/postgresjs@v3.4.4/mod.js";

Deno.serve(async () => {
  const sqlText = new TextDecoder().decode(Uint8Array.from(atob(SCHEMA_B64), (c) => c.charCodeAt(0)));
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1 });
  try {
    await sql.unsafe(sqlText).simple();
    return new Response(JSON.stringify({ ok: true }), { headers: { "content-type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: String(e) }), { status: 500, headers: { "content-type": "application/json" } });
  } finally {
    await sql.end();
  }
});
