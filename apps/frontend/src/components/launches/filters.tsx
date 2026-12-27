'use client';

import { useCalendar, ListStateFilter } from '@gitroom/frontend/components/launches/calendar.context';
import clsx from 'clsx';
import dayjs from 'dayjs';
import { FC, useCallback, useState } from 'react';
import { SelectCustomer } from '@gitroom/frontend/components/launches/select.customer';
import { SelectChannels } from '@gitroom/frontend/components/launches/select.channels';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import i18next from 'i18next';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { BottomSheet } from '@gitroom/frontend/components/ui/bottom.sheet.component';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterIcon,
  SearchIcon,
} from '@gitroom/frontend/components/ui/icons';
import { isUSCitizen } from '@gitroom/frontend/components/launches/helpers/isuscitizen.utils';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { SearchPostsModal } from '@gitroom/frontend/components/launches/search.posts.modal';

// Helper function to get start and end dates based on display type
function getDateRange(
  display: 'day' | 'week' | 'month' | 'list',
  referenceDate?: string
) {
  const date = referenceDate ? newDayjs(referenceDate) : newDayjs();

  switch (display) {
    case 'day':
      return {
        startDate: date.format('YYYY-MM-DD'),
        endDate: date.format('YYYY-MM-DD'),
      };
    case 'week':
      return {
        startDate: date.startOf('isoWeek').format('YYYY-MM-DD'),
        endDate: date.endOf('isoWeek').format('YYYY-MM-DD'),
      };
    case 'month':
      return {
        startDate: date.startOf('month').format('YYYY-MM-DD'),
        endDate: date.endOf('month').format('YYYY-MM-DD'),
      };
    case 'list':
      return {
        startDate: date.format('YYYY-MM-DD'),
        endDate: date.format('YYYY-MM-DD'),
      };
  }
}

// One choice out of a few, side by side
const Segments: FC<{
  value: string;
  options: { value: string; label: string; onClick: () => void }[];
}> = ({ value, options }) => (
  <div className="flex p-[3px] gap-[2px] rounded-[11px] bg-btnSimple text-[14px] font-[600] mobile:w-full mobile:overflow-x-auto">
    {options.map((option) => (
      <button
        type="button"
        key={option.value}
        aria-pressed={option.value === value}
        onClick={option.onClick}
        className={clsx(
          'h-[36px] px-[14px] mobile:px-[8px] mobile:flex-1 mobile:min-w-fit whitespace-nowrap rounded-[8px] transition-colors',
          option.value === value
            ? 'bg-newBgColorInner text-textItemFocused shadow-sm'
            : 'text-textItemBlur hover:text-newTextColor'
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
);

const Step: FC<{
  label: string;
  onClick: () => void;
  forward?: boolean;
  disabled?: boolean;
}> = ({ label, onClick, forward, disabled }) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    disabled={disabled}
    className="w-[36px] h-[36px] mobile:w-[44px] mobile:h-[44px] rounded-[10px] flex items-center justify-center hover:bg-btnSimple disabled:opacity-40 disabled:cursor-not-allowed rtl:rotate-180"
  >
    {forward ? <ChevronRightIcon size={20} /> : <ChevronLeftIcon size={20} />}
  </button>
);

export const Filters = () => {
  const calendar = useCalendar();
  const t = useT();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const modal = useModals();

  // Set dayjs locale based on current language
  const currentLanguage = i18next.resolvedLanguage || 'en';
  dayjs.locale();

  // the period in words, short is the phone version
  const getDisplayText = (short?: boolean) => {
    const start = newDayjs(calendar.startDate);
    const end = newDayjs(calendar.endDate);
    const us = isUSCitizen();
    const month = short ? 'MMM' : 'MMMM';
    const year = short ? '' : ' YYYY';

    switch (calendar.display) {
      case 'day':
        return start.format(
          us
            ? `${short ? 'ddd' : 'dddd'}, ${month} D${short ? '' : ', YYYY'}`
            : `${short ? 'ddd' : 'dddd'}, D ${month}${year}`
        );
      case 'week': {
        const sameMonth = start.isSame(end, 'month');
        const from = us
          ? start.format(sameMonth ? `${month} D` : 'MMM D')
          : start.format(sameMonth ? 'D' : 'D MMM');
        const to = us
          ? end.format((sameMonth ? 'D' : 'MMM D') + (short ? '' : ', YYYY'))
          : end.format((sameMonth ? `D ${month}` : 'D MMM') + year);
        return `${from} – ${to}`;
      }
      case 'month':
        return start.format('MMMM YYYY');
      default:
        return '';
    }
  };

  const setToday = useCallback(() => {
    const today = newDayjs();
    const currentRange = getDateRange(
      calendar.display as 'day' | 'week' | 'month'
    );

    // Check if we're already showing today's range
    if (
      calendar.startDate === currentRange.startDate &&
      calendar.endDate === currentRange.endDate
    ) {
      return; // No need to set the same range
    }

    calendar.setFilters({
      startDate: currentRange.startDate,
      endDate: currentRange.endDate,
      display: calendar.display as 'day' | 'week' | 'month',
      customer: calendar.customer,
    });
  }, [calendar]);

  const setDay = useCallback(() => {
    // If already in day view and showing today, don't change
    if (calendar.display === 'day') {
      const todayRange = getDateRange('day');
      if (calendar.startDate === todayRange.startDate) {
        return;
      }
    }

    const range = getDateRange('day');
    calendar.setFilters({
      startDate: range.startDate,
      endDate: range.endDate,
      display: 'day',
      customer: calendar.customer,
    });
  }, [calendar]);

  const setWeek = useCallback(() => {
    // If already in week view and showing current week, don't change
    if (calendar.display === 'week') {
      const currentWeekRange = getDateRange('week');
      if (calendar.startDate === currentWeekRange.startDate) {
        return;
      }
    }

    const range = getDateRange('week');
    calendar.setFilters({
      startDate: range.startDate,
      endDate: range.endDate,
      display: 'week',
      customer: calendar.customer,
    });
  }, [calendar]);

  const setMonth = useCallback(() => {
    // If already in month view and showing current month, don't change
    if (calendar.display === 'month') {
      const currentMonthRange = getDateRange('month');
      if (calendar.startDate === currentMonthRange.startDate) {
        return;
      }
    }

    const range = getDateRange('month');
    calendar.setFilters({
      startDate: range.startDate,
      endDate: range.endDate,
      display: 'month',
      customer: calendar.customer,
    });
  }, [calendar]);

  const setList = useCallback(() => {
    if (calendar.display === 'list') {
      return;
    }

    const range = getDateRange('list');
    calendar.setFilters({
      startDate: range.startDate,
      endDate: range.endDate,
      display: 'list',
      customer: calendar.customer,
    });
  }, [calendar]);

  const setCustomer = useCallback(
    (customer: string) => {
      if (calendar.customer === customer) {
        return; // No need to set the same customer
      }
      calendar.setFilters({
        startDate: calendar.startDate,
        endDate: calendar.endDate,
        display: calendar.display as 'day' | 'week' | 'month',
        customer: customer,
      });
    },
    [calendar]
  );

  const next = useCallback(() => {
    const currentStart = newDayjs(calendar.startDate);
    let nextStart: dayjs.Dayjs;

    switch (calendar.display) {
      case 'day':
        nextStart = currentStart.add(1, 'day');
        break;
      case 'week':
        nextStart = currentStart.add(1, 'week');
        break;
      case 'month':
        nextStart = currentStart.add(1, 'month');
        break;
      default:
        nextStart = currentStart.add(1, 'week');
    }

    const range = getDateRange(
      calendar.display as 'day' | 'week' | 'month',
      nextStart.format('YYYY-MM-DD')
    );
    calendar.setFilters({
      startDate: range.startDate,
      endDate: range.endDate,
      display: calendar.display as 'day' | 'week' | 'month',
      customer: calendar.customer,
    });
  }, [calendar]);

  const previous = useCallback(() => {
    const currentStart = newDayjs(calendar.startDate);
    let prevStart: dayjs.Dayjs;

    switch (calendar.display) {
      case 'day':
        prevStart = currentStart.subtract(1, 'day');
        break;
      case 'week':
        prevStart = currentStart.subtract(1, 'week');
        break;
      case 'month':
        prevStart = currentStart.subtract(1, 'month');
        break;
      default:
        prevStart = currentStart.subtract(1, 'week');
    }

    const range = getDateRange(
      calendar.display as 'day' | 'week' | 'month',
      prevStart.format('YYYY-MM-DD')
    );
    calendar.setFilters({
      startDate: range.startDate,
      endDate: range.endDate,
      display: calendar.display as 'day' | 'week' | 'month',
      customer: calendar.customer,
    });
  }, [calendar]);

  const isListView = calendar.display === 'list';

  const openSearch = useCallback(() => {
    modal.openModal({
      id: 'search-posts',
      title: t('search_posts', 'Search posts'),
      closeOnClickOutside: true,
      closeOnEscape: true,
      withCloseButton: true,
      children: <SearchPostsModal calendar={calendar} />,
      size: '80%',
    });
  }, [modal, t, calendar]);

  const setListStateFilter = useCallback(
    (next: ListStateFilter) => () => {
      if (calendar.listState === next) return;
      calendar.setListState(next);
    },
    [calendar]
  );

  const listStateOptions: { value: ListStateFilter; label: string }[] = [
    { value: 'all', label: t('all', 'All') },
    { value: 'scheduled', label: t('scheduled', 'Scheduled') },
    { value: 'draft', label: t('draft', 'Draft') },
    { value: 'published', label: t('published', 'Published') },
  ];

  const previousPage = useCallback(() => {
    if (calendar.listPage > 0) {
      calendar.setListPage(calendar.listPage - 1);
    }
  }, [calendar]);

  const nextPage = useCallback(() => {
    if (calendar.listPage < calendar.listTotalPages - 1) {
      calendar.setListPage(calendar.listPage + 1);
    }
  }, [calendar]);

  const views = [
    { value: 'day', label: t('day', 'Day'), onClick: setDay },
    { value: 'week', label: t('week', 'Week'), onClick: setWeek },
    { value: 'month', label: t('month', 'Month'), onClick: setMonth },
    { value: 'list', label: t('list', 'List'), onClick: setList },
  ];

  return (
    <div className="text-textColor flex flex-wrap gap-[8px] items-center select-none">
      {/* phones: the view switcher first, then the period or the list filter */}
      {!isListView ? (
        <div className="flex flex-1 items-center gap-[4px] mobile:order-3 mobile:basis-full mobile:min-w-0">
          <h2 className="text-[20px] mobile:text-[17px] font-[700] tracking-[-0.01em] tabular-nums whitespace-nowrap pe-[8px] mobile:flex-1 mobile:truncate">
            <span className="mobile:hidden">{getDisplayText()}</span>
            <span className="hidden mobile:inline">{getDisplayText(true)}</span>
          </h2>
          <Step label={t('previous', 'Previous')} onClick={previous} />
          <button
            type="button"
            onClick={setToday}
            className="h-[36px] mobile:h-[44px] px-[12px] rounded-[10px] text-[14px] font-[600] hover:bg-btnSimple"
          >
            {t('today', 'Today')}
          </button>
          <Step label={t('next', 'Next')} onClick={next} forward />
        </div>
      ) : (
        <div className="flex flex-1 items-center gap-[12px] mobile:flex-wrap mobile:order-3 mobile:basis-full mobile:min-w-0">
          <Segments
            value={calendar.listState}
            options={listStateOptions.map((option) => ({
              ...option,
              onClick: setListStateFilter(option.value),
            }))}
          />
          {calendar.listTotalPages > 1 && (
            <div className="flex items-center gap-[4px] text-[14px] tabular-nums">
              <Step
                label={t('previous', 'Previous')}
                onClick={previousPage}
                disabled={calendar.listPage <= 0}
              />
              {t('page', 'Page')} {calendar.listPage + 1} {t('of', 'of')}{' '}
              {calendar.listTotalPages}
              <Step
                label={t('next', 'Next')}
                onClick={nextPage}
                disabled={calendar.listPage >= calendar.listTotalPages - 1}
                forward
              />
            </div>
          )}
        </div>
      )}
      {/* phones get a single filter button that opens the filters sheet */}
      <div className="contents mobile:hidden">
        <SelectCustomer
          customer={calendar.customer as string}
          onChange={(customer: string) => setCustomer(customer)}
          integrations={calendar.integrations}
        />
        <SelectChannels />
      </div>
      <button
        type="button"
        aria-label={t('search_posts', 'Search posts')}
        data-tooltip-id="tooltip"
        data-tooltip-content={t('search_posts', 'Search posts')}
        onClick={openSearch}
        className="mobile:order-2 w-[42px] h-[42px] rounded-[10px] flex justify-center items-center hover:bg-btnSimple"
      >
        <SearchIcon />
      </button>
      {calendar.integrations.length > 1 && (
        <button
          type="button"
          aria-label={t('select_channels', 'Select Channels')}
          onClick={() => setFiltersOpen(true)}
          className={clsx(
            'hidden mobile:flex mobile:order-2 relative w-[42px] h-[42px] rounded-[10px] justify-center items-center',
            calendar.selectedChannels && 'bg-boxFocused text-textItemFocused'
          )}
        >
          <FilterIcon />
        </button>
      )}
      <div className="mobile:order-1 mobile:flex-1 mobile:min-w-0">
        <Segments value={calendar.display} options={views} />
      </div>
      {filtersOpen && (
        <BottomSheet
          title={t('select_channels', 'Select Channels')}
          onClose={() => setFiltersOpen(false)}
          button={{
            label: t('done', 'Done'),
            onClick: () => setFiltersOpen(false),
          }}
        >
          <SelectCustomer
            list={true}
            customer={calendar.customer as string}
            onChange={(customer: string) => setCustomer(customer)}
            integrations={calendar.integrations}
          />
          <SelectChannels list={true} />
        </BottomSheet>
      )}
    </div>
  );
};
