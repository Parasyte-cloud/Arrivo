// Run: node plugins/withoutIosBackgroundCalls.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { stripModes, stripVoipRegistration } = require("./withoutIosBackgroundCalls");

assert.deepStrictEqual(
  stripModes({ UIBackgroundModes: ["audio", "voip", "remote-notification"] }).UIBackgroundModes,
  ["remote-notification"]
);
assert.deepStrictEqual(stripModes({}), {});

const swift = "func a() {\n    StreamVideoReactNative.voipRegistration()\n    return true\n}\n";
assert.strictEqual(stripVoipRegistration(swift), "func a() {\n    return true\n}\n");

// Order matters, see the plugin.
const { plugins } = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "app.json"), "utf8")).expo;
const names = plugins.map((p) => (Array.isArray(p) ? p[0] : p));
const ours = names.indexOf("./plugins/withoutIosBackgroundCalls.js");
assert(ours >= 0 && ours < names.indexOf("@stream-io/video-react-native-sdk"), "must sit above the Stream plugin");

console.log("withoutIosBackgroundCalls: ok");
