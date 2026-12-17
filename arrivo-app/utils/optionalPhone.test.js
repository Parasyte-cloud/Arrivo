// Apple rejected the app for demanding a phone number (5.1.1(v)). Signing up and
// opening the app must work without one. Run: node utils/optionalPhone.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");

const app = read("App.js");
assert(!/whatsapp_number|country_of_residence|CompleteProfile/.test(app), "App.js must not hold people back over a missing number or country");

const signup = read("screens/SignupScreen.js");
assert(!/\bvalidatePhone\(/.test(signup), "signup numbers must be optional");
assert(!/enterCountry/.test(signup), "country must be optional at signup");

const profile = read("screens/ProfileScreen.js");
assert(!/\bvalidatePhone\(/.test(profile), "profile must save without a WhatsApp number");

console.log("optionalPhone: ok");
