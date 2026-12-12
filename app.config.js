// Injects the Google Maps key at build time so it is never committed.
// Set EXPO_PUBLIC_GOOGLE_MAPS_API_KEY locally in .env (git-ignored) and in EAS:
//   eas env:create --name EXPO_PUBLIC_GOOGLE_MAPS_API_KEY --value <key> --environment production --visibility sensitive
// Restrict the key in Google Cloud to the com.crimebook.app Android package (with its SHA-1)
// and iOS bundle id, and to the Maps SDK APIs only.
module.exports = ({ config }) => {
  const mapsKey = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
  if (!mapsKey) {
    console.warn("[app.config] EXPO_PUBLIC_GOOGLE_MAPS_API_KEY is not set; maps will not load.");
  }
  return {
    ...config,
    ios: {
      ...config.ios,
      config: { ...(config.ios?.config ?? {}), googleMapsApiKey: mapsKey },
    },
    android: {
      ...config.android,
      config: { ...(config.android?.config ?? {}), googleMaps: { apiKey: mapsKey } },
    },
  };
};
