import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// Temporary signed deployment import. Deleted after the reviewed batch is stored.
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const key = Deno.env.get('LOVABLE_API_KEY');
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key || !url || !serviceKey) return new Response('Import unavailable', { status: 503 });
  const timestamp = req.headers.get('x-import-timestamp') || '';
  const signature = req.headers.get('x-import-signature') || '';
  if (Math.abs(Date.now() - Number(timestamp)) > 60_000 || !/^\d+$/.test(timestamp)) return new Response('Unauthorized', { status: 401 });
  const body = await req.text();
  if (body.length > 2_000_000) return new Response('Batch too large', { status: 413 });
  const hmacKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const computed = [...new Uint8Array(await crypto.subtle.sign('HMAC', hmacKey, new TextEncoder().encode(timestamp + '.' + body)))].map(v => v.toString(16).padStart(2, '0')).join('');
  if (signature.length !== computed.length) return new Response('Unauthorized', { status: 401 });
  let diff = 0;
  for (let i = 0; i < signature.length; i++) diff |= signature.charCodeAt(i) ^ computed.charCodeAt(i);
  if (diff !== 0) return new Response('Unauthorized', { status: 401 });
  try {
    const payload = JSON.parse(body);
    if (!Array.isArray(payload.articles) || payload.articles.length > 20) return new Response('Invalid batch', { status: 400 });
    const client = createClient(url, serviceKey);
    if (payload.finalize === true) {
      const { data, error } = await client.from('blogs').select('id,slug,country_code,published').not('country_code', 'is', null);
      if (error) return Response.json({ error: error.message }, { status: 400 });
      const obsolete = (data || []).filter(b => b.slug !== `pubg-mobile-uc-guide-${b.country_code}`).map(b => b.id);
      if (obsolete.length) {
        const { error: removeError } = await client.from('blogs').delete().in('id', obsolete);
        if (removeError) return Response.json({ error: removeError.message }, { status: 400 });
      }
      return Response.json({ removedObsolete: obsolete.length, publishedCountries: (data || []).filter(b => b.published && !obsolete.includes(b.id)).length });
    }
    const rows = payload.articles.map((b: Record<string, unknown>) => {
      if (b.editorial_status !== 'reviewed' || Number(b.word_count) <= 1000 || !/^[a-z]{2}$/.test(String(b.country_code)) || !/^[a-z0-9-]+$/.test(String(b.slug))) throw new Error('Unreviewed or invalid article');
      return { title: b.title, slug: b.slug, excerpt: b.excerpt, content: b.content, author: b.author, featured_image_url: b.featured_image_url, published: true, country_code: b.country_code, language: b.language, word_count: b.word_count, editorial_status: b.editorial_status, meta_title: b.meta_title, meta_description: b.meta_description, tags: b.tags, sources: b.sources, created_at: b.created_at, updated_at: b.updated_at };
    });
    const { error } = await client.from('blogs').upsert(rows, { onConflict: 'slug' });
    if (error) return Response.json({ error: error.message }, { status: 400 });
    return Response.json({ imported: rows.length });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : 'Invalid import' }, { status: 400 }); }
});