'use client';

import { FC } from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useVisibleMenu } from '@gitroom/frontend/components/layout/top.menu';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

// the main menu on phones: always in reach of the thumb
export const MobileNav: FC = () => {
  const { firstMenu, secondMenu } = useVisibleMenu();
  const path = usePathname();
  const t = useT();

  return (
    <nav
      aria-label={t('main_menu', 'Main menu')}
      className="hidden mobile:flex fixed inset-x-0 bottom-0 z-[140] px-[8px] pb-[env(safe-area-inset-bottom)] bg-newBgColorInner border-t border-newBorder text-newTextColor"
    >
      {[...firstMenu, ...secondMenu].map((item) => {
        const active = path.indexOf(item.path) === 0;
        return (
          <Link
            key={item.path}
            href={item.path}
            prefetch={true}
            aria-current={active ? 'page' : undefined}
            className={clsx(
              'flex-1 min-w-0 h-[64px] flex flex-col items-center justify-center gap-[4px] text-[11px] font-[600]',
              active ? 'text-textItemFocused' : 'text-textItemBlur'
            )}
          >
            <span
              className={clsx(
                'h-[30px] w-[52px] rounded-full flex items-center justify-center transition-colors [&>svg]:w-[20px] [&>svg]:h-[20px]',
                active && 'bg-boxFocused'
              )}
            >
              {item.icon}
            </span>
            <span className="max-w-full truncate px-[2px] leading-[14px]">
              {item.name}
            </span>
          </Link>
        );
      })}
    </nav>
  );
};
