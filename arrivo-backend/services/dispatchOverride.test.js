// The admin override for assigning an unapproved driver: wired through service, route and console.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const read = (...p) => fs.readFileSync(path.join(__dirname, "..", "..", ...p), "utf8");

test("service only skips the approval check when allowUnapproved is set, and audits it", () => {
  const s = read("arrivo-backend", "services", "dispatch.js");
  assert.match(s, /!d\.is_verified && !allowUnapproved/);
  assert.match(s, /manual_assignment_unapproved_driver/);
  assert.match(s, /APPROVAL BYPASSED/);
});
test("route needs admin role and a reason for override", () => {
  const s = read("arrivo-backend", "routes", "admin.js");
  assert.match(s, /Only an admin can bypass driver approval/);
  assert.match(s, /reason for the override/);
  assert.match(s, /allowUnapproved: override/);
  assert.match(s, /req\.query\.unapproved === "1" && req\.user\.role === "admin"/);
});
test("console offers the override to admins only", () => {
  const s = read("arrivo-admin", "src", "components", "DispatchPanel.jsx");
  assert.match(s, /isAdmin/);
  assert.match(s, /admin override/);
});
