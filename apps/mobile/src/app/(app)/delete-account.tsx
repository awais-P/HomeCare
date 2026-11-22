import { useEffect, useState } from 'react';

import { DeleteAccountScreen } from '@homecare/shared/auth';
import { supabase } from '@homecare/shared/lib';

/** Riders and ustaads also lose their CNIC photos and selfie, which live in private storage. */
async function removePartnerDocuments() {
  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id;
  if (!userId) return;
  const bucket = supabase.storage.from('partner-documents');
  const { data: files } = await bucket.list(userId);
  if (files?.length) await bucket.remove(files.map((f) => `${userId}/${f.name}`));
}

export default function DeleteAccountRoute() {
  // Partners get an extra note about their documents and earnings history.
  const [isPartner, setIsPartner] = useState(false);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      const userId = data.session?.user.id;
      if (!userId) return;
      const { data: row } = await supabase.from('partners').select('id').eq('id', userId).maybeSingle();
      if (active) setIsPartner(!!row);
    });
    return () => {
      active = false;
    };
  }, []);
  return <DeleteAccountScreen beforeDelete={removePartnerDocuments} extraNoteKey={isPartner ? 'delete.partnerBody' : undefined} />;
}
