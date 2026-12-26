import { ProfessorSession } from "../components/ProfessorSession";
import { publicConfig } from "../lib/server";
import type { Metadata, Viewport } from "next";
import "@gtivr4/a1-design-system-react/tokens.css";
import "@gtivr4/a1-design-system-react/themes.css";
import "@gtivr4/a1-design-system-react/color-scheme.css";
import "./wardrobe.css";

export const metadata: Metadata = {
  title: "Vermont Professor",
  description: "Your private wardrobe and daily personal stylist.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const systemAppearance = `
  (() => {
    const preference = matchMedia("screen and (prefers-color-scheme: dark)");
    const classes = document.documentElement.classList;
    function setDark(dark) {
      classes.toggle("a1-theme-light", !dark);
      classes.toggle("a1-theme-dark", dark);
    }
    const sync = () => setDark(preference.matches);
    sync();
    preference.addEventListener("change", sync);
    window.addEventListener("beforeprint", () => setDark(false));
    window.addEventListener("afterprint", sync);
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className="a1-theme-heritage a1-theme-light vp-theme"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: systemAppearance }} />
      </head>
      <body>
        <ProfessorSession config={publicConfig()}>{children}</ProfessorSession>
      </body>
    </html>
  );
}
