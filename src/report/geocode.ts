import * as Location from "expo-location";

type Coords = { latitude: number; longitude: number };

// Uses the phone's own geocoder. Google's web geocoder refuses keys that are
// restricted to an Android or iOS app, which the app's Maps key has to be.

export async function addressAt(coords: Coords): Promise<string | null> {
  try {
    const [place] = await Location.reverseGeocodeAsync(coords);
    if (!place) return null;
    if (place.formattedAddress) return place.formattedAddress;
    const street = [place.streetNumber, place.street].filter(Boolean).join(" ") || place.name;
    const parts = [street, place.district, place.city, place.region].filter(Boolean);
    return [...new Set(parts)].join(", ") || null;
  } catch {
    return null;
  }
}

export async function coordsOf(address: string): Promise<Coords | null> {
  try {
    const [match] = await Location.geocodeAsync(address);
    return match ? { latitude: match.latitude, longitude: match.longitude } : null;
  } catch {
    return null;
  }
}
