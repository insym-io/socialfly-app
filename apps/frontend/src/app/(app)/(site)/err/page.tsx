export const dynamic = 'force-dynamic';

import { Metadata } from 'next';
import { getT } from '@gitroom/react/translation/get.translation.service.backend';
export const metadata: Metadata = {
  title: 'Error',
  description: '',
};
export default async function Page() {
  const t = await getT();
  return (
    <div className="bg-newBgColorInner flex-1 flex flex-col items-center justify-center text-center gap-[20px] p-[24px]">
      <h2 className="text-[20px] font-[700] text-balance">
        {t('page_did_not_load', 'This page did not load')}
      </h2>
      <p className="max-w-[44ch] text-[15px] leading-[1.5] text-textItemBlur">
        {t(
          'we_are_experiencing_some_difficulty_try_to_refresh_the_page',
          'We are experiencing some difficulty, try to refresh the page'
        )}
      </p>
      <a
        href="/launches"
        className="h-[44px] px-[20px] rounded-[10px] bg-btnPrimary text-white text-[14px] font-[600] flex items-center"
      >
        {t('go_to_calendar', 'Go to the calendar')}
      </a>
    </div>
  );
}
