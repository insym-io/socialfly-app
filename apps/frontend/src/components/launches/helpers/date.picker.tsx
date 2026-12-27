import { FC, useCallback, useState } from 'react';
import dayjs from 'dayjs';
import clsx from 'clsx';
import { Calendar } from '@mantine/dates';
import { useClickOutside } from '@mantine/hooks';
import { Button } from '@gitroom/react/form/button';
import { isUSCitizen } from './isuscitizen.utils';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  newDayjs,
  toPickerDate,
} from '@gitroom/frontend/components/layout/set.timezone';
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DropdownArrowIcon,
} from '@gitroom/frontend/components/ui/icons';

// one part of the time in the mobile sheet, typed or stepped with the arrows
const TimeField: FC<{
  value: number;
  min: number;
  max: number;
  pad?: boolean;
  onChange: (value: number) => void;
}> = ({ value, min, max, pad, onChange }) => {
  const t = useT();
  const [text, setText] = useState<string | null>(null);
  const format = (num: number) =>
    pad ? String(num).padStart(2, '0') : String(num);
  const step = (delta: number) => () => {
    const range = max - min + 1;
    onChange(((value - min + delta + range) % range) + min);
  };

  return (
    <div className="w-[74px] min-w-[56px] flex flex-col items-center gap-[4px] text-textItemBlur">
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('more', 'More')}
        onClick={step(1)}
        className="w-full h-[28px] rounded-[8px] flex items-center justify-center hover:bg-boxHover"
      >
        <DropdownArrowIcon rotated={true} />
      </button>
      <input
        value={text ?? format(value)}
        placeholder={format(value)}
        inputMode="numeric"
        maxLength={2}
        onFocus={() => setText('')}
        onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
        onBlur={() => {
          const num = parseInt(text || '', 10);
          if (!isNaN(num)) {
            onChange(Math.min(max, Math.max(min, num)));
          }
          setText(null);
        }}
        className="w-full h-[52px] rounded-[10px] border border-newColColor focus:border-btnPrimary bg-newBgColorInner text-center text-[16px] font-[600] text-textColor outline-none"
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={t('less', 'Less')}
        onClick={step(-1)}
        className="w-full h-[28px] rounded-[8px] flex items-center justify-center hover:bg-boxHover"
      >
        <DropdownArrowIcon />
      </button>
    </div>
  );
};

// the calendar and the time, in the desktop popover or in the mobile sheet
export const DatePickerPanel: FC<{
  date: dayjs.Dayjs;
  onChange: (day: dayjs.Dayjs) => void;
  sheet?: boolean;
}> = (props) => {
  const { date, onChange, sheet } = props;
  const t = useT();
  const [month, setMonth] = useState(toPickerDate(date));

  // the pickers give machine-local dates, so their wall clock is read with
  // plain dayjs and then placed in the user's timezone
  const changeDate = useCallback(
    (type: 'date' | 'time') => (day: Date) => {
      onChange(
        newDayjs(
          type === 'time'
            ? date.format('YYYY-MM-DD') + ' ' + dayjs(day).format('HH:mm:ss')
            : dayjs(day).format('YYYY-MM-DD') + ' ' + date.format('HH:mm:ss')
        )
      );
    },
    [date]
  );

  const changeTime = useCallback(
    (hour: number, minute: number) => {
      onChange(
        newDayjs(
          date.format('YYYY-MM-DD') +
            ' ' +
            [hour, minute, 0].map((p) => String(p).padStart(2, '0')).join(':')
        )
      );
    },
    [date]
  );

  const twelveHours = isUSCitizen();
  const pm = date.hour() >= 12;
  return (
    <div className="flex flex-col">
      <div
        className={clsx(
          'flex items-center gap-[16px] mb-[12px]',
          !sheet && 'hidden'
        )}
      >
        <div className="w-[55px] text-[15px] font-[600]">
          {t('date', 'Date')}
        </div>
        <div className="flex-1 h-[52px] px-[16px] flex items-center rounded-[10px] border border-newColColor bg-newBgColorInner text-[14px]">
          {date.format('ddd, D MMMM')}
        </div>
      </div>
      <div
        className={clsx(
          sheet
            ? 'bg-newSettings rounded-[12px] px-[16px] py-[12px] mb-[24px]'
            : 'mb-[12px]'
        )}
      >
        <div className="flex items-center gap-[8px] mb-[12px]">
          <div className="flex-1 text-[15px] font-[600]">
            {dayjs(month).format('MMMM YYYY')}
          </div>
          <button
            type="button"
            aria-label={t('previous_month', 'Previous month')}
            onClick={() => setMonth(dayjs(month).subtract(1, 'month').toDate())}
            className="w-[32px] h-[32px] flex justify-center items-center cursor-pointer text-textItemBlur rounded-[8px] hover:bg-boxHover"
          >
            <ChevronLeftIcon
              size={20}
              strokeWidth={1.8}
              className="rtl:rotate-180"
            />
          </button>
          <button
            type="button"
            aria-label={t('next_month', 'Next month')}
            onClick={() => setMonth(dayjs(month).add(1, 'month').toDate())}
            className="w-[32px] h-[32px] flex justify-center items-center cursor-pointer text-textItemBlur rounded-[8px] hover:bg-boxHover"
          >
            <ChevronRightIcon
              size={20}
              strokeWidth={1.8}
              className="rtl:rotate-180"
            />
          </button>
        </div>
        <Calendar
          fullWidth={true}
          locale={dayjs.locale()}
          month={month}
          onMonthChange={setMonth}
          onChange={(day) => {
            setMonth(day);
            changeDate('date')(day);
          }}
          value={toPickerDate(date)}
          dayClassName={(day, modifiers) =>
            clsx(
              '!w-full !max-w-[40px] !h-[40px] !leading-[40px] !rounded-[8px] !text-[14px]',
              modifiers.selected
                ? '!bg-btnPrimary !text-white !font-[600] !outline-none'
                : modifiers.outside
                ? '!text-newTextColor/20 !font-[400]'
                : dayjs(day).isSame(toPickerDate(newDayjs()), 'day')
                ? '!text-textItemFocused !font-[700]'
                : '!text-newTextColor !font-[500]'
            )
          }
          classNames={{
            calendarHeader: '!hidden',
            cell: '!py-[4px] !border-t-0 text-center',
            day: 'hover:bg-boxHover',
            weekday: '!text-[13px] !font-[500] !text-textItemBlur',
            weekdayCell: '!pb-[4px] !h-[39px]',
          }}
        />
      </div>
      <div className="flex items-center gap-[16px]">
        <div className="w-[55px] text-[15px] font-[600]">
          {t('time', 'Time')}
        </div>
        <div className="flex items-center gap-[12px] min-w-0">
          <div className="flex rtl:flex-row-reverse items-center gap-[4px] min-w-0">
            {twelveHours ? (
              <TimeField
                value={date.hour() % 12 || 12}
                min={1}
                max={12}
                onChange={(hour) =>
                  changeTime((hour % 12) + (pm ? 12 : 0), date.minute())
                }
              />
            ) : (
              <TimeField
                value={date.hour()}
                min={0}
                max={23}
                pad={true}
                onChange={(hour) => changeTime(hour, date.minute())}
              />
            )}
            <div className="text-[14px] font-[600]">:</div>
            <TimeField
              value={date.minute()}
              min={0}
              max={59}
              pad={true}
              onChange={(minute) => changeTime(date.hour(), minute)}
            />
          </div>
          {twelveHours && (
            <div className="h-[52px] flex gap-[3px] p-[4px] rounded-[8px] border border-newColColor bg-newBgColorInner">
              {[false, true].map((isPm) => (
                <div
                  key={String(isPm)}
                  onClick={() =>
                    changeTime(
                      (date.hour() % 12) + (isPm ? 12 : 0),
                      date.minute()
                    )
                  }
                  className={clsx(
                    'w-[44px] h-[44px] flex justify-center items-center rounded-[6px] text-[14px] cursor-pointer select-none',
                    isPm === pm
                      ? 'bg-boxFocused text-textItemFocused'
                      : 'text-textItemBlur'
                  )}
                >
                  {isPm ? 'pm' : 'am'}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const DatePicker: FC<{
  date: dayjs.Dayjs;
  onChange: (day: dayjs.Dayjs) => void;
  // opens a picker somewhere else instead of the popover
  onOpen?: () => void;
}> = (props) => {
  const { date, onChange, onOpen } = props;
  const [open, setOpen] = useState(false);
  const t = useT();

  const changeShow = useCallback(() => {
    setOpen((prev) => !prev);
  }, []);
  const ref = useClickOutside<HTMLDivElement>(() => {
    setOpen(false);
  });
  return (
    <div
      className="px-[16px] border border-newTableBorder hover:bg-boxHover transition-colors cursor-pointer rounded-[10px] mobile:rounded-[8px] justify-center flex gap-[8px] items-center relative h-[44px] mobile:h-[34px] text-[15px] mobile:text-[13px] whitespace-nowrap font-[600] ml-[7px] mobile:ml-0 select-none flex-1 mobile:min-w-0"
      onClick={onOpen || changeShow}
      ref={ref}
    >
      <div className="cursor-pointer">
        <CalendarIcon />
      </div>
      <div className="cursor-pointer mobile:hidden">
        {date.format(isUSCitizen() ? 'ddd, MMM D, h:mm A' : 'ddd D MMM, HH:mm')}
      </div>
      <div className="cursor-pointer hidden mobile:block truncate">
        {date.format(isUSCitizen() ? 'MMM D, h:mm A' : 'D MMM, HH:mm')}
      </div>
      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="animate-fadeIn absolute bottom-[100%] mb-[8px] start-[50%] -translate-x-[50%] bg-newBgColorInner border border-newTableBorder shadow-menu text-textColor rounded-[16px] z-[300] p-[16px] w-[328px] flex flex-col whitespace-normal cursor-default"
        >
          <DatePickerPanel date={date} onChange={onChange} />
          <Button className="mt-[16px]" onClick={changeShow}>
            {t('done', 'Done')}
          </Button>
        </div>
      )}
    </div>
  );
};
