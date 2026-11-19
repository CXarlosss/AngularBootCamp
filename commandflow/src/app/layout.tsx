import { Providers } from './providers';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import './globals.css';

export const metadata = {
  title: 'CommandFlow | High-Performance Task Workspace',
  description: 'Keyboard-first, zero-latency task management.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="dark">
      <body className="bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
        <NuqsAdapter>
          <Providers>
            {children}
          </Providers>
        </NuqsAdapter>
      </body>
    </html>
  );
}
