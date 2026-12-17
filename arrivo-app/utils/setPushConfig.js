import { StreamVideoClient, StreamVideoRN } from "@stream-io/video-react-native-sdk";
import { fetchStreamCallAuth } from "./streamPushAuth";

// Push provider names — these must EXACTLY match whatever names are used
// when registering the Firebase/APNs credentials for this app (rider) in
// the Stream Dashboard's Push Notifications settings. The driver app uses
// its own distinct set (see its own utils/setPushConfig.js) since it has a
// different bundle id / package name and therefore its own Firebase
// Android app + Apple VoIP certificate.
const ANDROID_PUSH_PROVIDER_NAME = "firebase-video-rider";

export function setPushConfig() {
  StreamVideoRN.setPushConfig({
    // No ios block on purpose. Apple rejected the VoIP and audio background modes
    // (2.5.4), so iPhone calls work only while the app is open. A normal
    // notification still goes out for a call. See plugins/withoutIosBackgroundCalls.js.
    android: {
      pushProviderName: ANDROID_PUSH_PROVIDER_NAME,
      incomingChannel: {
        id: "incoming_call_channel",
        name: "Call notifications",
        vibration: true,
      },
      // Keeps the call alive if the rider switches apps or locks the phone, via a
      // foreground service when backgrounded. Paired with
      // "androidKeepCallAlive": true in app.json.
      enableOngoingCalls: true,
    },
    // Riders only ever have one active ride/trip at a time — a second
    // incoming call while already on one should be rejected outright
    // rather than interrupting the first, mirroring how a real phone
    // handles a second incoming call during an active one.
    shouldRejectCallWhenBusy: true,

    createStreamVideoClient: async () => {
      const auth = await fetchStreamCallAuth().catch((e) => {
        console.error("Could not set up calling (push):", e.message);
        return null;
      });
      if (!auth) return undefined;

      const tokenProvider = async () => {
        const fresh = await fetchStreamCallAuth();
        if (!fresh) throw new Error("Not logged in");
        return fresh.videoToken;
      };

      return StreamVideoClient.getOrCreateInstance({
        apiKey: auth.apiKey,
        user: { id: auth.userId },
        tokenProvider,
        options: { rejectCallWhenBusy: true },
      });
    },
  });
}
