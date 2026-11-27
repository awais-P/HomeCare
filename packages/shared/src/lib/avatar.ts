import { supabase } from './supabase';

/** Public link of a profile photo in the `avatars` bucket (paths change on every upload). */
export function avatarUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}
