import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tecxas API — Sua IA, seus provedores',
  description: 'Um espaço único para conversar com seus modelos de inteligência artificial.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
