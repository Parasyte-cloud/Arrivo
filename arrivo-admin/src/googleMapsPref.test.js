// Ops maps start on the free basic map; Google only after someone turns it on. PArAsYtE
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const lib = read("./lib/googleMaps.js");
assert.match(lib, /localStorage\.getItem\(PREF_KEY\) === "1"/, "Google is opt-in per browser");
assert.match(lib, /Boolean\(googleMapsKey\) &&/, "no key means never Google");
const trip = read("./components/TripMap.jsx");
assert.match(trip, /const basic = failed \|\| !wantGoogle;/);
assert.match(trip, /if \(basic\) return <LeafletTripMap/);
assert.match(read("./components/FlightMap.jsx"), /failed \|\| !wantGoogle \? <LeafletFlightMap/);
assert.match(read("./pages/TripTrackerPage.jsx"), /setGooglePreferred\(mapMode\.mode !== "google"\)/);
for (const f of ["./lib/googleMaps.js", "./components/TripMap.jsx", "./components/FlightMap.jsx", "./pages/TripTrackerPage.jsx"]) assert.doesNotMatch(read(f), /\u2014/, f);
console.log("ok  Ops maps are basic by default and Google is a per-browser opt-in");
