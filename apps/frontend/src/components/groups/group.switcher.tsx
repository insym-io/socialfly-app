'use client';

import React, { FC, useCallback, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { usePathname } from 'next/navigation';
import { useClickOutside } from '@mantine/hooks';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Title } from '@gitroom/frontend/components/layout/title';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import {
  CheckmarkIcon,
  ChevronDownIcon,
} from '@gitroom/frontend/components/ui/icons';

// the screens that show the Pages of one group
const screens = ['/launches', '/analytics', '/pages'];

const GroupSwitcher: FC = () => {
  const t = useT();
  const { group, current, groups, setGroup } = useGroup();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const button = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setSearch('');
  }, []);
  const ref = useClickOutside<HTMLDivElement>(close);

  // the chosen one has the focus, so the arrows start from it
  useEffect(() => {
    if (open) {
      ref.current
        ?.querySelector<HTMLElement>('input, [aria-checked="true"]')
        ?.focus();
    }
  }, [open]);

  const choose = (id: string) => () => {
    setGroup(id);
    close();
    button.current?.focus();
  };

  const keys = (e: React.KeyboardEvent) => {
    if (!open) {
      return;
    }
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      button.current?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') {
      return;
    }
    e.preventDefault();
    const items = Array.from(
      ref.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') || []
    );
    const now = items.indexOf(document.activeElement as HTMLElement);
    items[
      now < 0
        ? 0
        : (now + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    ]?.focus();
  };

  const all = t('all_groups', 'All groups');
  const options = [
    ...(search ? [] : [{ id: '', name: all, total: undefined }]),
    ...groups.filter((p) =>
      p.name.toLowerCase().includes(search.trim().toLowerCase())
    ),
  ];

  return (
    <div className="relative min-w-0 select-none" ref={ref} onKeyDown={keys}>
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('group_switcher', 'Group: {{name}}', {
          name: current?.name || all,
          interpolation: { escapeValue: false },
        })}
        onClick={() => (open ? close() : setOpen(true))}
        className={clsx(
          'max-w-full h-[40px] mobile:h-[44px] ps-[14px] pe-[10px] rounded-[10px] flex items-center gap-[8px] text-[14px] font-[600] tracking-normal transition-colors',
          current
            ? 'bg-boxFocused text-textItemFocused'
            : 'bg-btnSimple text-btnText hover:brightness-95'
        )}
      >
        <span className="truncate max-w-[220px]">{current?.name || all}</span>
        <ChevronDownIcon size={16} rotated={open} className="shrink-0" />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={t('channel_groups', 'Groups')}
          className="fixed mobile:start-[16px] mt-[8px] z-[500] w-[280px] max-h-[min(420px,70vh)] p-[6px] flex flex-col gap-[2px] overflow-y-auto rounded-[14px] border border-newTableBorder bg-newBgColorInner text-newTextColor shadow-menu scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner"
        >
          {groups.length > 8 && (
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('group_search', 'Find a group')}
              aria-label={t('group_search', 'Find a group')}
              className="shrink-0 h-[44px] mb-[4px] px-[12px] rounded-[10px] border border-newTableBorder bg-newBgColorInner text-[15px] font-[500] tracking-normal outline-none focus:border-btnPrimary"
            />
          )}
          {options.map((p) => (
            <button
              type="button"
              role="menuitemradio"
              aria-checked={group === p.id}
              key={p.id}
              onClick={choose(p.id)}
              className={clsx(
                'shrink-0 h-[44px] px-[12px] rounded-[10px] flex items-center gap-[12px] text-start text-[14px] tracking-normal outline-none',
                group === p.id
                  ? 'font-[600] bg-boxFocused text-textItemFocused'
                  : 'font-[500] hover:bg-boxHover focus-visible:bg-boxHover'
              )}
            >
              <span className="flex-1 min-w-0 truncate">{p.name}</span>
              {group === p.id ? (
                <CheckmarkIcon className="shrink-0" />
              ) : (
                <span className="text-[13px] tabular-nums text-textItemBlur">
                  {p.total}
                </span>
              )}
            </button>
          ))}
          {!options.length && (
            <div className="px-[12px] py-[10px] text-[14px] font-[500] tracking-normal text-textItemBlur">
              {t('group_none_found', 'No group has this name')}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// The name of the screen, and whose Pages it shows. On phones the group takes
// the place of the name, which the menu at the bottom already says.
export const TitleAndGroup: FC = () => {
  const path = usePathname();
  const { groups } = useGroup();
  if (!groups.length || !screens.some((p) => path.indexOf(p) === 0)) {
    return <Title />;
  }
  return (
    <div className="flex items-center gap-[16px] min-w-0">
      <div className="shrink-0 mobile:sr-only">
        <Title />
      </div>
      <GroupSwitcher />
    </div>
  );
};
