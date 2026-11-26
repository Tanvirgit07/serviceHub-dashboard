import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import AppProvider from "@/provider/AppProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", weight: ["500", "600", "700", "800"], display: "swap" });
const hind = Hind_Siliguri({ subsets: ["bengali", "latin"], variable: "--font-hind", weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "ServiceHub Admin",
  description: "ServiceHub platform administration dashboard",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${jakarta.variable} ${hind.variable} antialiased`}>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
