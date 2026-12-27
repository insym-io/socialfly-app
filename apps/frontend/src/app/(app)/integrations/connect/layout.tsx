import { Metadata } from 'next';
import { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'SocialFLy Connect your account',
};

export default async function ConnectLinkLayout({
  children,
}: {
  children: ReactNode;
}) {
  // w-full: the page can be taller than a small window, and w-screen then adds
  // a horizontal scrollbar next to the vertical one
  return (
    <main className="flex min-h-dvh w-full bg-newBgColor text-newTextColor">
      {children}
    </main>
  );
}
