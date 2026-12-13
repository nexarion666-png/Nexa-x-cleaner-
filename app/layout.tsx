import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title:"Nexa X Cleaner", description:"Private X post cleanup dashboard" };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }