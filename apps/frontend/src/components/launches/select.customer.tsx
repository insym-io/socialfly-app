'use client';

import { uniqBy } from 'lodash';
import React, { FC, useCallback, useEffect, useMemo, useState } from 'react';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import clsx from 'clsx';
import { useClickOutside } from '@mantine/hooks';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useShallow } from 'zustand/react/shallow';
import { CheckmarkIcon } from '@gitroom/frontend/components/ui/icons';

export const SelectCustomer: FC<{
  onChange: (value: string) => void;
  integrations: Integrations[];
  customer?: string;
  list?: boolean;
}> = (props) => {
  const { onChange, integrations, customer: currentCustomer, list } = props;
  const { setCurrent } = useLaunchStore(
    useShallow((state) => ({
      setCurrent: state.setCurrent,
    }))
  );
  const toaster = useToaster();
  const t = useT();
  const [customer, setCustomer] = useState(currentCustomer || '');
  const [pos, setPos] = useState<any>({});
  const [open, setOpen] = useState(false);
  const ref = useClickOutside(() => {
    if (open) {
      setOpen(false);
    }
  });

  const openClose = useCallback(() => {
    if (open) {
      setOpen(false);
      return;
    }

    const { x, top, bottom } = ref.current?.getBoundingClientRect();
    const below = window.innerHeight - bottom - 16;
    const above = top - 16;
    // the button can sit near the end of a sheet: open where there is room
    const up = below < 240 && above > below;
    setPos({
      left: Math.max(8, Math.min(x, window.innerWidth - 268)),
      maxHeight: Math.min(320, up ? above : below),
      ...(up ? { bottom: window.innerHeight - top + 8 } : { top: bottom + 8 }),
    });
    setOpen(true);
  }, [open]);

  // caught first, so the dialog around the menu stays open
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        ref.current?.querySelector('button')?.focus();
      }
    };
    const close = () => setOpen(false);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  const totalCustomers = useMemo(() => {
    return uniqBy(integrations, (i) => i?.customer?.id).length;
  }, [integrations]);

  const selectCustomer = useCallback(
    (id: string) => () => {
      if (id) {
        toaster.show(
          t('group_channels_selected', 'Channels of the group selected'),
          'success'
        );
      }
      setCustomer(id);
      onChange(id);
      setOpen(false);
      setCurrent('global');
    },
    [onChange]
  );

  if (totalCustomers <= 1) {
    return null;
  }

  const customers = uniqBy(integrations, (u) => u?.customer?.name).filter(
    (f) => f.customer?.name
  );

  // a chosen group can be given up again
  const options = [
    ...(customer ? [{ id: '', name: t('all_groups', 'All groups') }] : []),
    ...customers.map((p) => ({ id: p.customer!.id, name: p.customer!.name })),
  ];

  if (list) {
    return (
      <div
        className="flex flex-col pb-[16px]"
        role="radiogroup"
        aria-label={t('channel_groups', 'Groups')}
      >
        <div className="pb-[4px] text-[14px] font-[600] text-textItemBlur">
          {t('channel_groups', 'Groups')}
        </div>
        {options.map((p) => {
          const selected = customer === p.id;
          return (
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={selectCustomer(p.id)}
              key={p.id}
              className="min-h-[48px] rounded-[10px] flex items-center justify-between gap-[12px] text-start select-none"
            >
              <span className="min-w-0 text-[14px] font-[600] truncate">
                {p.name}
              </span>
              <span
                className={clsx(
                  'w-[24px] h-[24px] shrink-0 rounded-full border-[1.5px] flex justify-center items-center',
                  selected ? 'border-btnPrimary' : 'border-textItemBlur'
                )}
              >
                {selected && (
                  <span className="w-[12px] h-[12px] rounded-full bg-btnPrimary" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  const current = customers.find((p) => p.customer?.id === customer)?.customer
    ?.name;

  return (
    <div className="relative select-none z-[500]" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        aria-label={
          current
            ? `${t('choose_a_group', 'Choose a group')}: ${current}`
            : t('choose_a_group', 'Choose a group')
        }
        data-tooltip-id="tooltip"
        data-tooltip-content={current || t('choose_a_group', 'Choose a group')}
        onClick={openClose}
        className={clsx(
          'h-[44px] w-[44px] rounded-[10px] border flex items-center justify-center transition-colors',
          open ? 'border-btnPrimary' : 'border-newTableBorder',
          current
            ? 'bg-boxFocused text-textItemFocused'
            : 'text-newTextColor hover:bg-boxHover'
        )}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2.5 15V5.5A1.5 1.5 0 0 1 4 4h3.4a1.5 1.5 0 0 1 1.1.5L9.8 6H16a1.5 1.5 0 0 1 1.5 1.5V15a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 15Z" />
        </svg>
      </button>
      {open && (
        <div
          style={pos}
          className="fixed w-[260px] p-[6px] flex flex-col overflow-y-auto bg-newBgColorInner text-newTextColor border border-newTableBorder rounded-[14px] shadow-menu scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner"
        >
          <div className="px-[12px] pt-[8px] pb-[4px] text-[13px] text-textItemBlur">
            {t('channel_groups', 'Groups')}
          </div>
          {options.map((p) => {
            const selected = customer === p.id;
            return (
              <button
                type="button"
                aria-pressed={selected}
                onClick={selectCustomer(p.id)}
                key={p.id}
                className={clsx(
                  'shrink-0 h-[44px] px-[12px] rounded-[8px] flex items-center justify-between gap-[12px] text-start text-[14px]',
                  selected
                    ? 'font-[600] bg-boxFocused text-textItemFocused'
                    : 'font-[500] hover:bg-boxHover'
                )}
              >
                <span className="min-w-0 truncate">{p.name}</span>
                {selected && <CheckmarkIcon className="shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
