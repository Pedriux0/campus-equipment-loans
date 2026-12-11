import type { Metadata } from "next";
import { Space_Grotesk } from "next/font/google";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

// next/font downloads the font at build time and serves it from this site,
// so visitors' browsers never contact Google. (Figma design font: Space Grotesk.)
const sans = Space_Grotesk({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Campus AV & Equipment Loans",
  description: "Borrow AV gear and equipment from the campus depot",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <div className="site-shell">
          <SiteHeader />
          {children}
          <footer className="site-footer">
            <p>Campus Services · Equipment Loans</p>
          </footer>
        </div>
      </body>
    </html>
  );
}
