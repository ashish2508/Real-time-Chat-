import type { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "./components/providers";
import "./globals.css";

const hackMono = localFont({
  src: [
    {
      path: "../../public/fonts/HackNerdFontMono-Regular-Subset.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/HackNerdFontMono-Bold-Subset.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-hack-mono",
  display: "swap",
});
export const metadata: Metadata = {
  title: "Realtime chat",
  description: "a chat room that gets destroyed automitcally after 10 mins or by a button pressed by you",
  icons: {
    icon: [
      { url: "/faviconx32.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/faviconx64.ico", sizes: "64x64", type: "image/x-icon" },
    ],
    shortcut: "/faviconx32.ico",
    apple: "/faviconx64.ico",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${hackMono.variable}  h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
