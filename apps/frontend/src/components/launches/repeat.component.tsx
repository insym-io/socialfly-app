'use client';

import { FC, Fragment, useMemo, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useClickOutside } from '@mantine/hooks';
import clsx from 'clsx';
import {
  RepeatIcon,
  DropdownArrowIcon,
  CheckmarkIcon,
} from '@gitroom/frontend/components/ui/icons';
const getList = (t: (key: string, fallback: string) => string) => [
  {
    value: 1,
    label: t('day', 'Day'),
  },
  {
    value: 2,
    label: t('two_days', 'Two Days'),
  },
  {
    value: 3,
    label: t('three_days', 'Three Days'),
  },
  {
    value: 4,
    label: t('four_days', 'Four Days'),
  },
  {
    value: 5,
    label: t('five_days', 'Five Days'),
  },
  {
    value: 6,
    label: t('six_days', 'Six Days'),
  },
  {
    value: 7,
    label: t('week', 'Week'),
  },
  {
    value: 14,
    label: t('two_weeks', 'Two Weeks'),
  },
  {
    value: 30,
    label: t('month', 'Month'),
  },
  {
    value: null,
    label: t('cancel', 'Cancel'),
  },
];
export const RepeatComponent: FC<{
  repeat: number | null;
  onChange: (newVal: number) => void;
  list?: boolean;
}> = (props) => {
  const { repeat } = props;
  const t = useT();
  const list = getList(t);
  const [isOpen, setIsOpen] = useState(false);

  const ref = useClickOutside(() => {
    if (!isOpen) {
      return;
    }
    setIsOpen(false);
  });

  const everyLabel = useMemo(() => {
    if (!repeat) {
      return '';
    }
    return list.find((p) => p.value === repeat)?.label;
  }, [repeat, list]);

  // "do not repeat" comes first
  const options = [
    ...list.filter((p) => !p.value),
    ...list.filter((p) => p.value),
  ];

  if (props.list) {
    return (
      <div className="flex flex-col gap-[8px]">
        {options.map((p) => {
          const selected = p.value ? repeat === p.value : !repeat;
          return (
            <div
              onClick={() => props.onChange(Number(p.value))}
              key={p.label}
              className="min-h-[48px] px-[12px] flex items-center justify-between gap-[12px] cursor-pointer select-none"
            >
              <div className="text-[14px] font-[400]">
                {p.value ? p.label : t('do_not_repeat', 'Do Not Repeat')}
              </div>
              <div
                className={clsx(
                  'w-[24px] h-[24px] rounded-full border-[1.5px] flex justify-center items-center',
                  selected ? 'border-btnPrimary' : 'border-newTextColor/20'
                )}
              >
                {selected && (
                  <div className="w-[12px] h-[12px] rounded-full bg-btnPrimary" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={ref} className="relative select-none">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'h-[44px] px-[14px] rounded-[10px] border flex gap-[8px] items-center text-[14px] font-[600] whitespace-nowrap transition-colors hover:bg-boxHover',
          isOpen ? 'border-btnPrimary' : 'border-newTableBorder'
        )}
      >
        <RepeatIcon />
        <span>
          {repeat
            ? `${t(
                'repeat_post_every_label',
                'Repeat Post Every'
              )} ${everyLabel}`
            : t('repeat', 'Repeat')}
        </span>
        <DropdownArrowIcon rotated={isOpen} />
      </button>
      {isOpen && (
        <div
          role="menu"
          className="z-[300] absolute start-0 bottom-[calc(100%+8px)] bg-newBgColorInner text-newTextColor border border-newTableBorder rounded-[14px] shadow-menu p-[6px] flex flex-col w-[230px]"
        >
          {options.map((p, index) => {
            const selected = p.value ? repeat === p.value : !repeat;
            return (
              <Fragment key={p.label}>
                {index === 1 && (
                  <div className="border-t border-newTableBorder mt-[4px] pt-[10px] pb-[4px] px-[12px] text-[13px] text-textItemBlur">
                    {t('repeat_post_every_label', 'Repeat Post Every')}
                  </div>
                )}
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    props.onChange(Number(p.value));
                    setIsOpen(false);
                  }}
                  className={clsx(
                    'h-[38px] px-[12px] rounded-[8px] flex items-center justify-between gap-[12px] text-start text-[14px] hover:bg-boxHover',
                    selected ? 'font-[600]' : 'font-[500]'
                  )}
                >
                  {p.value ? p.label : t('do_not_repeat', 'Do Not Repeat')}
                  {selected && <CheckmarkIcon className="text-btnPrimary" />}
                </button>
              </Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
};
