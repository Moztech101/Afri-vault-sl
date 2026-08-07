import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/AuthProvider";
import { FarmerAuthProvider } from "@/components/FarmerAuthProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AgriVault SL",
  description: "Agricultural Warehouse Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthProvider>
          <FarmerAuthProvider>
            {children}
          </FarmerAuthProvider>
        </AuthProvider>
      </body>
    </html>
  );
}