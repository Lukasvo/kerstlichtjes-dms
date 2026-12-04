import type { House } from '@/config/houses';
import { STREET } from '@/config/street';

const WIDTH = 640;
const HEIGHT = 420;
const FOV = 80;

/**
 * The Street View image the façade was measured on. Loaded straight from Google with a key
 * that only works on this site; the image is never stored or hosted here.
 */
export function StreetViewPhoto({ house }: { house: House }) {
  const key = process.env.STREETVIEW_BROWSER_KEY;
  if (!key) return null;
  // Aim by address: Google then points the camera from its own panorama position to its own
  // address point, which centres the house far better than our GRB heading (the 2009
  // panoramas sit 1 to 2 m off in GPS).
  const params = new URLSearchParams({
    size: `${WIDTH}x${HEIGHT}`,
    location: house.photoLocation ?? `${STREET.name} ${house.numbers[0]}, ${STREET.postcode} ${STREET.municipality}, België`,
    fov: String(FOV),
    pitch: '5',
    source: 'outdoor',
    key,
  });
  return (
    <figure style={{ margin: 0 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://maps.googleapis.com/maps/api/streetview?${params}`}
        alt={`Street View-beeld van de gevel van nummer ${house.numbers.join(', ')}`}
        width={WIDTH}
        height={HEIGHT}
        loading="lazy"
        style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }}
      />
      <figcaption className="muted" style={{ fontSize: '0.85rem', marginTop: 4 }}>
        Google Street View. Je huis staat in het midden.
      </figcaption>
    </figure>
  );
}
