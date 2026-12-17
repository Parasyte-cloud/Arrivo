// Takes the VoIP and background audio modes back out of the iPhone build.
//
// Apple rejected the app over them (2.5.4). The Stream plugin adds both and has
// no iPhone-only switch, so turning its options off would break Android calls too.
// Calls on iPhone still work while the app is open.
//
// Keep this ABOVE the Stream plugin in app.json. Expo runs the last plugin
// first, so above means this runs after Stream has added its bits.
//
// To bring background calls back: remove this from app.json and put the ios
// block back in utils/setPushConfig.js.
// Run: node plugins/withoutIosBackgroundCalls.test.js

const { withInfoPlist, withAppDelegate } = require("@expo/config-plugins");

const REMOVED_MODES = ["voip", "audio"];

function stripModes(plist) {
  if (Array.isArray(plist.UIBackgroundModes)) {
    plist.UIBackgroundModes = plist.UIBackgroundModes.filter((m) => !REMOVED_MODES.includes(m));
  }
  return plist;
}

// Without the voip mode there is nothing to register for at launch.
function stripVoipRegistration(contents) {
  return contents.replace(/^[ \t]*(StreamVideoReactNative\.voipRegistration\(\)|\[StreamVideoReactNative voipRegistration\];)[ \t]*\r?\n?/gm, "");
}

module.exports = function withoutIosBackgroundCalls(config) {
  config = withInfoPlist(config, (c) => {
    c.modResults = stripModes(c.modResults);
    return c;
  });
  return withAppDelegate(config, (c) => {
    c.modResults.contents = stripVoipRegistration(c.modResults.contents);
    return c;
  });
};
module.exports.stripModes = stripModes;
module.exports.stripVoipRegistration = stripVoipRegistration;
