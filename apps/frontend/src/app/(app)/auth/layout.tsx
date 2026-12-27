import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { MantineWrapper } from '@gitroom/react/helpers/mantine.wrapper';
import { Toaster } from '@gitroom/react/toaster/toaster';
const ReturnUrlComponent = loadDynamic(() => import('./return.url.component'));
export default async function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  const t = await getT();

  return (
    <MantineWrapper>
      <Toaster />
      <div className="relative overflow-hidden flex flex-1 flex-col items-center min-h-dvh w-full px-[24px] bg-newBgColor text-newTextColor">
        <ReturnUrlComponent />
        <main className="w-full max-w-[360px] flex-1 flex flex-col justify-center py-[48px]">
          {children}
        </main>
        <footer className="pb-[28px] flex gap-[20px] text-[13px] text-textItemBlur">
          <a
            className="hover:text-newTextColor"
            href="https://socialfly.site/terms"
          >
            {t('terms_of_service', 'Terms of Service')}
          </a>
          <a
            className="hover:text-newTextColor"
            href="https://socialfly.site/privacy"
          >
            {t('privacy_policy', 'Privacy Policy')}
          </a>
        </footer>
      </div>
    </MantineWrapper>
  );
}
