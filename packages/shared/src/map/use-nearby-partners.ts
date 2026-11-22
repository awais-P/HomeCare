import { useEffect, useState } from 'react';

import { supabase } from '../lib';

import type { LatLng, NearbyPartner } from './types';

/** How often the "riders near you" badges refresh. */
const REFRESH_MS = 20_000;

export type NearbyState = {
  partners: NearbyPartner[];
  /** Free (not on a job right now). */
  freeCount: number;
  loading: boolean;
};

/**
 * Riders (or ustaads) online near a spot, refreshed every 20 s, so customers can see whether a
 * delivery or visit is possible right now. Positions are rounded by the database; no names or ids.
 */
export function useNearbyPartners(center: LatLng | null, kind: 'rider' | 'ustaad'): NearbyState {
  const [state, setState] = useState<NearbyState>({ partners: [], freeCount: 0, loading: true });
  const lat = center?.latitude;
  const lng = center?.longitude;

  useEffect(() => {
    if (lat === undefined || lng === undefined) return;
    let active = true;
    const load = async () => {
      const { data, error } = await supabase.rpc('nearby_partners', { lat, lng, p_role: kind });
      if (!active) return;
      if (error) {
        setState((prev) => ({ ...prev, loading: false }));
        return;
      }
      const partners = (data ?? []).map((p) => ({ latitude: p.latitude, longitude: p.longitude, busy: p.busy, kind }));
      setState({ partners, freeCount: partners.filter((p) => !p.busy).length, loading: false });
    };
    void load();
    const timer = setInterval(() => void load(), REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [lat, lng, kind]);

  return state;
}
