'use client';

import React, { FC, useCallback, useMemo, useState } from 'react';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import dayjs from 'dayjs';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { Select } from '@gitroom/react/form/select';
import { Button } from '@gitroom/react/form/button';
import utc from 'dayjs/plugin/utc';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
// @ts-ignore
import useKeypress from 'react-use-keypress';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { sortBy } from 'lodash';
import { usePreventWindowUnload } from '@gitroom/react/helpers/use.prevent.window.unload';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  fromUtc,
  newDayjs,
} from '@gitroom/frontend/components/layout/set.timezone';
import { TrashIcon } from '@gitroom/frontend/components/ui/icons';

dayjs.extend(utc);

const hours = [...Array(24).keys()].map((i) => ({
  value: i,
}));

const minutes = [...Array(60).keys()].map((i) => ({
  value: i,
}));

export const TimeTable: FC<{
  integration: Integrations;
  mutate: () => void;
}> = (props) => {
  const t = useT();
  const {
    integration: { time },
    mutate,
  } = props;
  const [currentTimes, setCurrentTimes] = useState([...time]);
  const [hour, setHour] = useState(0);
  const [minute, setMinute] = useState(0);
  const fetch = useFetch();
  const modal = useModals();
  usePreventWindowUnload(true);

  const askClose = useCallback(async () => {
    if (
      !(await deleteDialog(
        t(
          'are_you_sure_you_want_to_close_the_window',
          'Are you sure you want to close the window?'
        ),
        t('yes_close', 'Yes, close')
      ))
    ) {
      return;
    }
    modal.closeAll();
  }, []);

  useKeypress('Escape', askClose);

  // by its time, not its place: the list on screen is sorted, the saved one is not
  const removeSlot = useCallback(
    (value: number) => () => {
      setCurrentTimes((prev) => prev.filter((p) => p.time !== value));
    },
    []
  );

  const addHour = useCallback(() => {
    const calculateMinutes =
      newDayjs()
        .utc()
        .startOf('day')
        .add(hour, 'hours')
        .add(minute, 'minutes')
        .diff(newDayjs().utc().startOf('day'), 'minutes') -
      newDayjs().utcOffset();
    setCurrentTimes((prev) =>
      prev.some((p) => p.time === calculateMinutes)
        ? prev
        : [...prev, { time: calculateMinutes }]
    );
  }, [hour, minute]);

  const times = useMemo(() => {
    return sortBy(
      currentTimes.map(({ time }) => ({
        value: time,
        formatted: fromUtc(
          dayjs.utc().startOf('day').add(time, 'minutes')
        ).format('HH:mm'),
      })),
      (p) => p.value
    );
  }, [currentTimes]);

  const save = useCallback(async () => {
    await fetch(`/integrations/${props.integration.id}/time`, {
      method: 'POST',
      body: JSON.stringify({
        time: currentTimes,
      }),
    });
    mutate();
    modal.closeAll();
  }, [currentTimes]);

  return (
    <div className="w-full flex flex-col gap-[20px]">
      <p className="text-[15px] leading-[1.5] text-textItemBlur">
        {t(
          'time_slots_text',
          'New posts are offered the next free time from this list, every day.'
        )}
      </p>
      <div className="flex gap-[10px] items-end">
        <div className="flex-1">
          <Select
            label={t('hour', 'Hour')}
            name="hour"
            disableForm={true}
            hideErrors={true}
            value={hour}
            onChange={(e) => setHour(Number(e.target.value))}
          >
            {hours.map((h) => (
              <option key={h.value} value={h.value}>
                {h.value.toString().padStart(2, '0')}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex-1">
          <Select
            label={t('minutes', 'Minutes')}
            name="minutes"
            disableForm={true}
            hideErrors={true}
            value={minute}
            onChange={(e) => setMinute(Number(e.target.value))}
          >
            {minutes.map((m) => (
              <option key={m.value} value={m.value}>
                {m.value.toString().padStart(2, '0')}
              </option>
            ))}
          </Select>
        </div>
        <Button secondary={true} className="!h-[42px]" onClick={addHour}>
          {t('add', 'Add')}
        </Button>
      </div>

      {times.length === 0 ? (
        <div className="py-[28px] text-center text-[15px] text-textItemBlur">
          {t('time_slots_empty', 'No times yet. Add the first one above.')}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-[8px] max-h-[40dvh] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-transparent">
          {times.map((timeSlot, index) => (
            <li
              key={`${timeSlot.value}-${index}`}
              className="flex items-center h-[46px] ps-[14px] pe-[4px] rounded-[10px] border border-newTableBorder"
            >
              <span className="flex-1 text-[15px] font-[600] tabular-nums">
                {timeSlot.formatted}
              </span>
              <button
                type="button"
                aria-label={t('remove_time', 'Remove {{time}}', {
                  time: timeSlot.formatted,
                })}
                onClick={removeSlot(timeSlot.value)}
                className="w-[38px] h-[38px] flex items-center justify-center rounded-[8px] text-textItemBlur hover:text-[#c4281c] dark:hover:text-[#ff8a80] hover:bg-boxHover transition-colors"
              >
                <TrashIcon size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Button className="w-full !h-[46px]" onClick={save}>
        {t('save_times', 'Save times')}
      </Button>
    </div>
  );
};
