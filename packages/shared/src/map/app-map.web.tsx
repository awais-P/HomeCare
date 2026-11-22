import 'maplibre-gl/dist/maplibre-gl.css';

import maplibregl from 'maplibre-gl';
import { forwardRef, useEffect, useImperativeHandle, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import { useColors, useColorSchemeName } from '../theme';

import { MAP_STYLES, STREET_ZOOM, type AppMapHandle, type AppMapProps } from './types';

/**
 * Web version of AppMap (maplibre-gl), used by the browser preview so screens can be checked
 * without a phone. Same props and behaviour as the native app-map.tsx.
 */
export const AppMap = forwardRef<AppMapHandle, AppMapProps>(function AppMap(
  { initialCenter, initialZoom = STREET_ZOOM, zones, marker, rider, nearby, showUserLocation, onPress, onMoveStart, onMoveEnd, bottomInset = 0, style },
  ref,
) {
  const containerRef = useRef<ComponentRef<typeof View>>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const scheme = useColorSchemeName();
  const colors = useColors();
  const handlers = useRef({ onPress, onMoveStart, onMoveEnd });
  handlers.current = { onPress, onMoveStart, onMoveEnd };

  useImperativeHandle(ref, () => ({
    flyTo: (center, zoom) =>
      mapRef.current?.flyTo({ center: [center.longitude, center.latitude], zoom: zoom ?? STREET_ZOOM, duration: 800 }),
  }));

  // Create the map once.
  useEffect(() => {
    const element = containerRef.current as unknown as HTMLElement | null;
    if (!element) return;
    const map = new maplibregl.Map({
      container: element,
      style: MAP_STYLES[scheme],
      center: [initialCenter.longitude, initialCenter.latitude],
      zoom: initialZoom,
      dragRotate: false,
      pitchWithRotate: false,
      attributionControl: { compact: true },
    });
    map.touchZoomRotate.disableRotation();
    map.on('click', () => handlers.current.onPress?.());
    map.on('movestart', (e) => {
      if ((e as { originalEvent?: unknown }).originalEvent) handlers.current.onMoveStart?.();
    });
    map.on('moveend', () => {
      const c = map.getCenter();
      handlers.current.onMoveEnd?.({ latitude: c.lat, longitude: c.lng });
    });
    if (showUserLocation) {
      map.addControl(new maplibregl.GeolocateControl({ trackUserLocation: false }), 'top-right');
    }
    // Keep the canvas the size of its container (layout settles after the map is created).
    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(element);
    mapRef.current = map;
    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; style/zones are synced by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setStyle(MAP_STYLES[scheme]);
  }, [scheme]);

  useEffect(() => {
    mapRef.current?.setPadding({ top: 0, left: 0, right: 0, bottom: bottomInset });
  }, [bottomInset]);

  // Zones overlay (re-added after every style load).
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const apply = () => {
      if (!zones) return;
      const source = map.getSource('service-zones') as maplibregl.GeoJSONSource | undefined;
      if (source) {
        source.setData(zones);
        return;
      }
      map.addSource('service-zones', { type: 'geojson', data: zones });
      map.addLayer({
        id: 'service-zones-fill',
        type: 'fill',
        source: 'service-zones',
        paint: { 'fill-color': colors.primary, 'fill-opacity': 0.08 },
      });
      map.addLayer({
        id: 'service-zones-line',
        type: 'line',
        source: 'service-zones',
        paint: { 'line-color': colors.primary, 'line-width': 1.5, 'line-opacity': 0.6 },
      });
    };
    if (map.isStyleLoaded()) apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
    };
  }, [zones, colors.primary]);

  // Pin for the selected address.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !marker) return;
    const pin = new maplibregl.Marker({ color: colors.primary, anchor: 'bottom' })
      .setLngLat([marker.longitude, marker.latitude])
      .addTo(map);
    return () => {
      pin.remove();
    };
  }, [marker, colors.primary]);

  // The rider's position (a round bike badge).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !rider) return;
    const element = document.createElement('div');
    element.style.cssText =
      `width:34px;height:34px;border-radius:17px;background:${colors.sauda};border:3px solid ${colors.surface};` +
      'box-shadow:0 2px 6px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font-size:17px;';
    element.textContent = '🛵';
    const badge = new maplibregl.Marker({ element, anchor: 'center' }).setLngLat([rider.longitude, rider.latitude]).addTo(map);
    return () => {
      badge.remove();
    };
  }, [rider, colors.sauda, colors.surface]);

  // Partners online nearby: small badges, faded while busy.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !nearby?.length) return;
    const badges = nearby.map((p) => {
      const element = document.createElement('div');
      const tint = p.kind === 'rider' ? colors.sauda : colors.ustaad;
      element.style.cssText =
        `width:24px;height:24px;border-radius:12px;background:${tint};border:2px solid ${colors.surface};opacity:${p.busy ? 0.45 : 1};` +
        'box-shadow:0 1px 4px rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-size:12px;';
      element.textContent = p.kind === 'rider' ? '🛵' : '🔧';
      return new maplibregl.Marker({ element, anchor: 'center' }).setLngLat([p.longitude, p.latitude]).addTo(map);
    });
    return () => badges.forEach((b) => b.remove());
  }, [nearby, colors.sauda, colors.ustaad, colors.surface]);

  // maplibre-gl's CSS makes its container `position: relative`, which would override an absolute
  // `style` from the screen, so the map gets its own inner view.
  return (
    <View style={style ?? { flex: 1 }}>
      <View ref={containerRef} style={{ flex: 1 }} />
    </View>
  );
});
