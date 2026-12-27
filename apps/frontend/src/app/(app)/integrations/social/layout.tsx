import { ReactNode } from 'react';

export default async function IntegrationLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-dvh w-full bg-newBgColor text-newTextColor">
      {children}
    </main>
  );
}
