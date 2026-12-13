import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.devnish.dropbin",
  appName: "Dropbin",
  // Static bundle produced by `bun run build:mobile`.
  webDir: "out",
  android: {
    // The app talks to https://dropbin.vercel.app, so no cleartext needed.
    allowMixedContent: false,
  },
  server: {
    androidScheme: "https",
  },
};

export default config;
