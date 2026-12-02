import { useEffect, useState } from "react";

// Loads the Google Maps JavaScript API once, on demand. The key is a browser key
// (VITE_GOOGLE_MAPS_API_KEY) restricted by HTTP referrer to the Ops Console domains,
// with the Maps JavaScript API and Routes API enabled. Without a key the
// Trip Tracker falls back to a basic OpenStreetMap map, so nothing breaks.
export const googleMapsKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

let loading = null;

export function loadGoogleMaps(key = googleMapsKey) {
  if (!key) return Promise.reject(new Error("No Google Maps key configured."));
  if (window.google?.maps?.Map) return Promise.resolve(window.google.maps);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    // Google calls this when the key is rejected (wrong referrer, API not enabled, billing off).
    window.gm_authFailure = () => {
      window.dispatchEvent(new CustomEvent("ra-gm-auth-failure"));
      reject(new Error("Google Maps rejected the API key. Check the referrer restriction and that the Maps JavaScript API is enabled."));
    };
    window.__raGmReady = () => resolve(window.google.maps);
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&v=weekly&callback=__raGmReady`;
    script.async = true;
    script.onerror = () => reject(new Error("Could not load Google Maps (blocked or offline)."));
    document.head.appendChild(script);
  });
  loading.catch(() => { loading = null; });
  return loading;
}

// Google bills every map it draws (US$7 per 1,000 loads after the first 10,000 a month), and the
// Trip Tracker redraws on every visit. So Ops starts on the free basic map, and a person who needs
// live traffic turns Google on with the map badge. The choice is kept per browser. PArAsYtE
const PREF_KEY = "ra_gm_on";
export function googlePreferred() {
  try { return Boolean(googleMapsKey) && window.localStorage.getItem(PREF_KEY) === "1"; } catch { return false; }
}
export function setGooglePreferred(on) {
  try { if (on) window.localStorage.setItem(PREF_KEY, "1"); else window.localStorage.removeItem(PREF_KEY); } catch { /* private mode: lasts this page only */ }
  window.dispatchEvent(new CustomEvent("ra-gm-pref", { detail: Boolean(on) }));
}
export function useGooglePreferred() {
  const [on, setOn] = useState(googlePreferred);
  useEffect(() => {
    const f = (e) => setOn(Boolean(e.detail) && Boolean(googleMapsKey));
    window.addEventListener("ra-gm-pref", f);
    return () => window.removeEventListener("ra-gm-pref", f);
  }, []);
  return on;
}
