import type { Metadata } from "next";
import { Comfortaa, Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin", "cyrillic"],
});

const comfortaa = Comfortaa({
  variable: "--font-comfortaa",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "yapigo",
  description: "Ігри з англійської за юнітами підручника",
};

const RootLayout = ({ children }: LayoutProps<"/">) => (
  <html
    lang="uk"
    className={`${nunito.variable} ${comfortaa.variable} h-full antialiased`}
  >
    {/* Розширення браузера можуть додавати атрибути до <body> до гідратації */}
    <body className="flex min-h-full flex-col" suppressHydrationWarning>
      {children}
    </body>
  </html>
);

export default RootLayout;
