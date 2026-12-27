import { getT } from '@gitroom/react/translation/get.translation.service.backend';

export const dynamic = 'force-dynamic';
import { ReactNode } from 'react';
import loadDynamic from 'next/dynamic';
import { FlightPanel } from '@gitroom/frontend/components/auth/flight.panel';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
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
      <div className="bg-newBgColor flex flex-1 p-[12px] mobile:p-0 gap-[12px] min-h-dvh w-full text-newTextColor">
        <ReturnUrlComponent />
        <div className="flex flex-col flex-1 lg:w-[560px] lg:flex-none rounded-[20px] mobile:rounded-none px-[24px] py-[28px] bg-newBgColorInner">
          <LogoTextComponent />
          <div className="w-full max-w-[400px] mx-auto flex-1 flex items-center py-[32px]">
            {children}
          </div>
          <div className="text-[13px] text-textItemBlur">
            Open source under AGPL-3.0.{' '}
            <a
              className="underline hover:text-newTextColor"
              href="https://github.com/insym-io/socialfly-app/tree/socialfly"
            >
              Source code
            </a>
          </div>
        </div>
        <div className="relative flex-1 hidden lg:flex items-end rounded-[20px] overflow-hidden bg-[#1f5eff] text-white">
          <FlightPanel days={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']} />
          <div className="relative p-[40px] pt-[120px] w-full bg-gradient-to-t from-[#1f5eff] from-40% to-transparent text-[40px] leading-[1.1] font-[700] tracking-[-0.025em]">
            Plan and publish your social posts
            <br />
            from one calendar
          </div>
        </div>
      </div>
    </MantineWrapper>
  );
}
