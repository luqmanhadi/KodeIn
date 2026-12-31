import "./globals.css";
import { PublicHeader } from "@/components/layout";

export const metadata = {
  title: "KODEIN | Belajar Teknologi Kreatif",
  description: "Belajar coding, game development, dan kreativitas digital bersama KODEIN.",
  icons: {
    icon: "/favicon-kodein.png",
    shortcut: "/favicon-kodein.png",
    apple: "/favicon-kodein.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id"><body><PublicHeader />{children}</body></html>;
}
