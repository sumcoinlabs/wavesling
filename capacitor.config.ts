import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appName: "WaveSling",
  appId: "com.wavesling.game",
  webDir: "dist",
  backgroundColor: "#0b3a4a",
  ios: {
    contentInset: "never",
    preferredContentMode: "mobile",
    backgroundColor: "#0b3a4a",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#0b3a4a",
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
