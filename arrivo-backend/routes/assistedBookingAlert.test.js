// A paid manual / staff-assisted booking becomes a ride; the drivers who hold
// that tier must be alerted, same as an app booking (POST /api/rides).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

test("handleAssistedBooking alerts drivers after the ride is created", () => {
  const src = fs.readFileSync(path.join(__dirname, "payments.js"), "utf8");
  assert.match(src, /const dispatch = require\("\.\.\/services\/dispatch"\)/);
  const fin = src.indexOf("await markOrderFinalized(pool, reference, newRide.id);");
  const alert = src.indexOf("dispatch.alertDrivers(newRide.id);");
  assert.ok(fin > 0 && alert > fin, "alertDrivers must follow the committed ride");
});
