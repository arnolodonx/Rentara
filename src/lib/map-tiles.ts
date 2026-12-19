export const TILE_SIZE = 256;
export const MIN_MAP_ZOOM = 4;
export const MAX_MAP_ZOOM = 18;
export const MAX_MERCATOR_LAT = 85.05112878;

export interface MapTileDescriptor {
  z: number;
  x: number;
  y: number;
  left: number;
  top: number;
  url: string;
  fallbackUrl: string;
}

export function clampLatitude(lat: number): number {
  return Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat));
}

export function normalizeLongitude(lng: number): number {
  if (lng >= -180 && lng <= 180) return lng;
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

export function clampZoom(zoom: number): number {
  return Math.max(MIN_MAP_ZOOM, Math.min(MAX_MAP_ZOOM, Math.round(zoom)));
}

/**
 * Converts geographic coordinates (lat, lng) into global Web Mercator pixel coordinates
 * at a given integer or fractional zoom level.
 */
export function latLngToWorldPoint(
  lat: number,
  lng: number,
  zoom: number
): { x: number; y: number } {
  const safeLat = clampLatitude(lat);
  const safeLng = normalizeLongitude(lng);
  const scale = TILE_SIZE * Math.pow(2, zoom);

  const sinLat = Math.sin((safeLat * Math.PI) / 180);
  const x = ((safeLng + 180) / 360) * scale;
  const y =
    (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;

  return { x, y };
}

/**
 * Converts global Web Mercator pixel coordinates back into geographic coordinates (lat, lng).
 */
export function worldPointToLatLng(
  x: number,
  y: number,
  zoom: number
): { lat: number; lng: number } {
  const scale = TILE_SIZE * Math.pow(2, zoom);
  const boundedY = Math.max(0, Math.min(scale, y));
  const lng = normalizeLongitude((x / scale) * 360 - 180);
  const n = Math.PI - (2 * Math.PI * boundedY) / scale;
  const lat = clampLatitude(
    (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  );

  return { lat, lng };
}

/**
 * Converts a point inside the map viewport (px from top-left) into geographic coordinates.
 */
export function viewportPixelToLatLng(params: {
  pixelX: number;
  pixelY: number;
  viewportWidth: number;
  viewportHeight: number;
  centerLat: number;
  centerLng: number;
  zoom: number;
}): { lat: number; lng: number } {
  const centerWorld = latLngToWorldPoint(
    params.centerLat,
    params.centerLng,
    params.zoom
  );
  const targetWorldX =
    centerWorld.x - params.viewportWidth / 2 + params.pixelX;
  const targetWorldY =
    centerWorld.y - params.viewportHeight / 2 + params.pixelY;

  return worldPointToLatLng(targetWorldX, targetWorldY, params.zoom);
}

/**
 * Converts geographic coordinates into viewport pixel coordinates relative to center.
 */
export function latLngToViewportPixel(params: {
  lat: number;
  lng: number;
  viewportWidth: number;
  viewportHeight: number;
  centerLat: number;
  centerLng: number;
  zoom: number;
}): { x: number; y: number } {
  const centerWorld = latLngToWorldPoint(
    params.centerLat,
    params.centerLng,
    params.zoom
  );
  const targetWorld = latLngToWorldPoint(params.lat, params.lng, params.zoom);

  return {
    x: params.viewportWidth / 2 + (targetWorld.x - centerWorld.x),
    y: params.viewportHeight / 2 + (targetWorld.y - centerWorld.y),
  };
}

/**
 * Computes visible OpenStreetMap tile descriptors covering a viewport around a center point.
 */
export function getVisibleOsmTiles(params: {
  centerLat: number;
  centerLng: number;
  zoom: number;
  viewportWidth: number;
  viewportHeight: number;
}): MapTileDescriptor[] {
  const z = clampZoom(params.zoom);
  const maxTileIdx = Math.pow(2, z);
  const centerWorld = latLngToWorldPoint(
    params.centerLat,
    params.centerLng,
    z
  );

  const originWorldX = centerWorld.x - params.viewportWidth / 2;
  const originWorldY = centerWorld.y - params.viewportHeight / 2;

  const minTileX = Math.floor(originWorldX / TILE_SIZE);
  const maxTileX = Math.floor(
    (originWorldX + params.viewportWidth) / TILE_SIZE
  );
  const minTileY = Math.max(0, Math.floor(originWorldY / TILE_SIZE));
  const maxTileY = Math.min(
    maxTileIdx - 1,
    Math.floor((originWorldY + params.viewportHeight) / TILE_SIZE)
  );

  const subdomains = ["a", "b", "c"];
  const tiles: MapTileDescriptor[] = [];
  for (let ty = minTileY; ty <= maxTileY; ty++) {
    for (let tx = minTileX; tx <= maxTileX; tx++) {
      const wrappedX = ((tx % maxTileIdx) + maxTileIdx) % maxTileIdx;
      const sub = subdomains[Math.abs(wrappedX + ty) % subdomains.length];
      tiles.push({
        z,
        x: wrappedX,
        y: ty,
        left: tx * TILE_SIZE - originWorldX,
        top: ty * TILE_SIZE - originWorldY,
        url: `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${wrappedX}/${ty}.png`,
        fallbackUrl: `https://tile.openstreetmap.org/${z}/${wrappedX}/${ty}.png`,
      });
    }
  }

  return tiles;
}
