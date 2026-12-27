'use client';

import { FC, MouseEvent, ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { BottomSheet } from '@gitroom/frontend/components/ui/bottom.sheet.component';
import { usePhone } from '@gitroom/frontend/components/ui/use.phone';

export interface PostMenuAction {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

const WIDTH = 200;
const ROW = 38;

// What can be done with a post: a menu at the button, a sheet on phones
export const PostMenu: FC<{
  actions: PostMenuAction[];
  title: string;
  className?: string;
}> = ({ actions, title, className }) => {
  const t = useT();
  const phone = usePhone();
  const [position, setPosition] = useState<{ left: number; top: number }>();
  const close = () => setPosition(undefined);

  useEffect(() => {
    if (!position) {
      return;
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', close);
    };
  }, [position]);

  const open = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const box = e.currentTarget.getBoundingClientRect();
    const height = actions.length * ROW + 12;
    setPosition({
      left: Math.max(8, Math.min(box.right - WIDTH, window.innerWidth - WIDTH - 8)),
      top:
        box.bottom + height + 8 > window.innerHeight
          ? Math.max(8, box.top - height - 4)
          : box.bottom + 4,
    });
  };

  const rows = actions.map((action, index) => (
    <button
      type="button"
      role="menuitem"
      key={action.label}
      autoFocus={index === 0 && !phone}
      onClick={() => {
        close();
        action.onClick();
      }}
      className={clsx(
        'w-full flex items-center text-start font-[500] rounded-[8px] hover:bg-boxHover',
        phone
          ? 'h-[52px] gap-[14px] text-[16px]'
          : 'h-[38px] gap-[10px] px-[10px] text-[14px]',
        action.danger && 'text-bad'
      )}
    >
      {/* the icons bring their own tooltip, the label says it here */}
      <span className="pointer-events-none w-[20px] flex justify-center">
        {action.icon}
      </span>
      {action.label}
    </button>
  ));

  return (
    <>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={!!position}
        aria-label={t('post_actions', 'Post actions')}
        onClick={open}
        className={clsx(
          'shrink-0 w-[26px] h-[22px] mobile:w-[44px] mobile:h-[44px] mobile:-me-[10px] rounded-[6px] flex items-center justify-center text-menuDots hover:text-newTextColor hover:bg-btnSimple',
          className
        )}
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <circle cx="3" cy="8" r="1.5" />
          <circle cx="8" cy="8" r="1.5" />
          <circle cx="13" cy="8" r="1.5" />
        </svg>
      </button>
      {position &&
        createPortal(
          // the portal is still inside the card for React: keep its clicks here
          <div
            className="text-newTextColor"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {phone ? (
              <BottomSheet title={title} onClose={close}>
                <div role="menu">{rows}</div>
              </BottomSheet>
            ) : (
              <>
                <div className="fixed inset-0 z-[599]" onClick={close} />
                <div
                  role="menu"
                  style={{ ...position, width: WIDTH }}
                  className="fixed z-[600] p-[6px] rounded-[12px] bg-newBgColorInner border border-newTableBorder shadow-menu"
                >
                  {rows}
                </div>
              </>
            )}
          </div>,
          document.body
        )}
    </>
  );
};
