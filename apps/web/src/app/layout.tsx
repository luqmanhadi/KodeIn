import "./globals.css";
import { PublicHeader } from "@/components/layout";

export const metadata = { title: "Kodein Learning", description: "Belajar skill digital dengan struktur dan mentor." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body><PublicHeader />{children}</body></html>;
}
