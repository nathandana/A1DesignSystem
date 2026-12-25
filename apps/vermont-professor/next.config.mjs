import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import path from "node:path";

const app = fileURLToPath(new URL(".", import.meta.url));
const installedNext = createRequire(import.meta.url).resolve("next/package.json");
const root = installedNext.startsWith(path.join(app, "node_modules") + path.sep)
  ? app
  : path.resolve(app, "../..");
export default {
  transpilePackages: ["@gtivr4/a1-design-system-react"],
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
