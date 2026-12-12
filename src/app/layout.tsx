import type { Metadata, Viewport } from "next";
import { Anton, Space_Grotesk, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const display = Anton({
  weight: "400", variable: "--font-display", subsets: ["latin"], display: "swap",
});
const monoUi = Space_Grotesk({
  weight: ["500", "700"], variable: "--font-mono-ui", subsets: ["latin"], display: "swap",
});
const sans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600"], variable: "--font-sans", subsets: ["latin"], display: "swap",
});

export const metadata: Metadata = {
  title: "Institut français du Togo — Culture, numérique & jeunesse",
  description: "Découvrez les événements confirmés et les communautés actives de l’Institut français du Togo.",
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F4F3EF",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${display.variable} ${monoUi.variable} ${sans.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
