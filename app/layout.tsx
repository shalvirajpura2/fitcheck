import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const sans = Space_Grotesk({ variable: "--font-sans", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "fit check — never repeat a fit",
  description: "rent outfits from your circle in ahmedabad. never repeat a fit.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#d4ff00" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-black">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
