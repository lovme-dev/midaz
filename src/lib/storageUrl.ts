import { supabase } from '@/integrations/supabase/client';

// Buckets are private in this workspace, so we hand out long-lived signed URLs
// (10 years) that behave like public links inside <img>/<video> tags.
const TEN_YEARS_IN_SECONDS = 60 * 60 * 24 * 365 * 10;

export async function getStoredFileUrl(bucket: string, path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, TEN_YEARS_IN_SECONDS);

  if (error || !data?.signedUrl) {
    throw error ?? new Error('Could not create a link for the uploaded file');
  }

  return data.signedUrl;
}
