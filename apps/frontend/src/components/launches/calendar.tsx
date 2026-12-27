'use client';

import React, {
  FC,
  Fragment,
  memo,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CalendarContext,
  Integrations,
  useCalendar,
  useNow,
} from '@gitroom/frontend/components/launches/calendar.context';
import dayjs from 'dayjs';
import 'dayjs/locale/en';
import 'dayjs/locale/he';
import 'dayjs/locale/ru';
import 'dayjs/locale/zh';
import 'dayjs/locale/fr';
import 'dayjs/locale/es';
import 'dayjs/locale/pt';
import 'dayjs/locale/de';
import 'dayjs/locale/it';
import 'dayjs/locale/ja';
import 'dayjs/locale/ko';
import 'dayjs/locale/ar';
import 'dayjs/locale/tr';
import 'dayjs/locale/vi';
import localizedFormat from 'dayjs/plugin/localizedFormat';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { ExistingDataContextProvider } from '@gitroom/frontend/components/launches/helpers/use.existing.data';
import { useDrag, useDrop } from 'react-dnd';
import { Integration, Post, State, Tags } from '@prisma/client';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { timer } from '@gitroom/helpers/utils/timer';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { groupBy, sortBy, uniqBy } from 'lodash';
import SafeImage from '@gitroom/react/helpers/safe.image';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { extend } from 'dayjs';
import { isUSCitizen } from './helpers/isuscitizen.utils';
import { StatisticsModal } from '@gitroom/frontend/components/launches/statistics';
import { MissingReleaseModal } from '@gitroom/frontend/components/launches/missing-release.modal';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import i18next from 'i18next';
import { AddEditModal } from '@gitroom/frontend/components/new-launch/add.edit.modal';
import { CreationMethodBadge } from '@gitroom/frontend/components/launches/creation.method.badge';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import {
  canDeletePublished,
  DeletePublishedBar,
  Tick,
  useDeletePublished,
} from '@gitroom/frontend/components/launches/delete.published';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import copy from 'copy-to-clipboard';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { stripHtmlValidation } from '@gitroom/helpers/utils/strip.html.validation';
import {
  fromUtc,
  newDayjs,
} from '@gitroom/frontend/components/layout/set.timezone';
import { Button } from '@gitroom/react/form/button';
import {
  CheckmarkIcon,
  ChevronUpIcon,
  PlusIcon,
} from '@gitroom/frontend/components/ui/icons';
import {
  PostMenu,
  PostMenuAction,
} from '@gitroom/frontend/components/launches/post.menu';
import { usePhone } from '@gitroom/frontend/components/ui/use.phone';

// Extend dayjs with necessary plugins
extend(isSameOrAfter);
extend(isSameOrBefore);
extend(localizedFormat);

// Initialize language
const updateDayjsLocale = () => {
  const currentLanguage = i18next.resolvedLanguage || 'en';
  dayjs.locale(currentLanguage);
};

// Set dayjs locale whenever i18next language changes
i18next.on('languageChanged', () => {
  updateDayjsLocale();
});

// Initial setup
updateDayjsLocale();

const convertTimeFormatBasedOnLocality = (time: number) => {
  if (isUSCitizen()) {
    return `${time % 12 || 12} ${time >= 12 ? 'PM' : 'AM'}`;
  } else {
    return `${time}:00`;
  }
};

export const hours = Array.from(
  {
    length: 24,
  },
  (_, i) => i
);

// The current time badge at the start of the now line
const NowTime: FC<{ time: string }> = ({ time }) => (
  <div className="rounded-[6px] bg-btnPrimary px-[5px] text-[12px] leading-[20px] font-[600] tabular-nums text-white whitespace-nowrap">
    {time}
  </div>
);

// Current time line across the week. It ticks on its own so the grid doesn't
// re-render every minute. An absolute grid child is placed inside the grid area
// it names, here the current hour row (after the header row).
const WeekNowLine: FC<{ days: dayjs.Dayjs[] }> = ({ days }) => {
  const now = useNow();
  const todayIndex = days.findIndex((day) => day.isSame(now, 'day'));
  if (todayIndex === -1) {
    return null;
  }

  const gridRow = `${now.hour() + 2} / ${now.hour() + 3}`;
  const top = `${(now.minute() / 60) * 100}%`;
  return (
    <>
      {/* covers this hour's label with the calendar background, the time takes its place */}
      <div
        className="absolute inset-0 bg-newBgColorInner pointer-events-none"
        style={{ gridColumn: '1 / 2', gridRow }}
      >
        <div
          className="absolute end-0 -translate-y-1/2"
          // just after midnight there is no room above the line
          style={{ top: now.hour() ? top : `max(${top}, 10px)` }}
        >
          {/* same format as the hour labels */}
          <NowTime time={now.format(isUSCitizen() ? 'h:mm A' : 'H:mm')} />
        </div>
      </div>
      {/* a piece per day, so nothing shows through the gaps of the sticky header */}
      {days.map((day, index) => (
        <div
          key={day.format('YYYY-MM-DD')}
          className="absolute start-0 end-0 h-0 flex items-center z-[15] pointer-events-none"
          style={{ gridColumn: `${index + 2} / ${index + 3}`, gridRow, top }}
        >
          {index === todayIndex ? (
            <>
              <div className="w-[8px] h-[8px] -ms-[4px] rounded-full bg-btnPrimary" />
              <div className="flex-1 h-[2px] bg-btnPrimary" />
            </>
          ) : (
            <div className="flex-1 h-[1px] bg-btnPrimary opacity-40" />
          )}
        </div>
      ))}
    </>
  );
};

// Current time line between the slots of the day view, as tall as the slot's bottom margin
const DayNowLine: FC<{ now: dayjs.Dayjs; className?: string }> = ({
  now,
  className,
}) => (
  <div
    className={clsx(
      'flex items-center h-[20px] shrink-0 pointer-events-none',
      className
    )}
  >
    {/* same format as the slot labels */}
    <NowTime time={now.format(isUSCitizen() ? 'h:mm A' : 'HH:mm')} />
    <div className="flex-1 h-[2px] rounded-full bg-btnPrimary" />
  </div>
);

// Shared hook for post actions (edit, delete, statistics)
export const usePostActions = (
  onMutate?: () => void,
  onClose?: () => void
) => {
  const t = useT();
  const fetch = useFetch();
  const modal = useModals();
  const toaster = useToaster();
  const { integrations, reloadCalendarView } = useCalendar();

  const mutate = useCallback(() => {
    reloadCalendarView();
    onMutate?.();
  }, [reloadCalendarView, onMutate]);

  const editPost = useCallback(
    (loadPost: any, isDuplicate?: boolean) => async () => {
      const post = {
        ...loadPost,
        publishDate: loadPost.actualDate || loadPost.publishDate,
      };

      const data = await (await fetch(`/posts/group/${post.group}`)).json();
      if (!data?.posts?.length) {
        toaster.show(t('post_not_found', 'Post not found'), 'warning');
        mutate();
        return;
      }
      const date = !isDuplicate
        ? null
        : (await (await fetch('/posts/find-slot')).json()).date;
      const publishDate = fromUtc(date || data.posts[0].publishDate);
      const ExistingData = !isDuplicate
        ? ExistingDataContextProvider
        : Fragment;
      modal.openModal({
        id: 'add-edit-modal',
        closeOnClickOutside: false,
        removeLayout: true,
        closeOnEscape: false,
        withCloseButton: false,
        askClose: true,
        fullScreen: true,
        classNames: {
          modal: 'w-[100%] max-w-[1400px] text-textColor',
        },
        children: (
          <ExistingData value={data}>
            <AddEditModal
              {...(isDuplicate
                ? {
                    onlyValues: data.posts.map(
                      ({ image, settings, content }: any) => ({
                        image,
                        settings,
                        content,
                      })
                    ),
                  }
                : {})}
              allIntegrations={integrations.map((p) => ({ ...p }))}
              reopenModal={editPost(post)}
              mutate={mutate}
              onClose={onClose}
              integrations={
                isDuplicate
                  ? integrations
                  : integrations
                      .slice(0)
                      .filter((f) => f.id === data.integration)
                      .map((p) => ({
                        ...p,
                        picture: data.integrationPicture,
                      }))
              }
              date={publishDate}
            />
          </ExistingData>
        ),
        size: '80%',
        title: ``,
      });
    },
    [integrations, fetch, modal, mutate, toaster, t, onClose]
  );

  const copyDebugJson = useCallback(
    (post: any) => () => {
      modal.openModal({
        title: t('copy_debug_json', 'Copy Debug JSON'),
        closeOnClickOutside: true,
        closeOnEscape: true,
        withCloseButton: true,
        classNames: {
          modal: 'w-[100%] max-w-[500px]',
        },
        children: <DebugJsonModal post={post} />,
      });
    },
    [modal, t]
  );

  const deletePost = useCallback(
    (post: any) => async () => {
      if (
        !(await deleteDialog(
          t(
            'are_you_sure_you_want_to_delete_post',
            'Are you sure you want to delete post?'
          ),
          undefined,
          undefined,
          undefined,
          true
        ))
      ) {
        return;
      }

      await fetch(`/posts/${post.group}`, {
        method: 'DELETE',
      });

      toaster.show(
        t('post_deleted_successfully', 'Post deleted successfully'),
        'success'
      );

      mutate();
    },
    [toaster, t, fetch, mutate]
  );

  const openStatistics = useCallback(
    (id: string) => () => {
      modal.openModal({
        title: t('statistics', 'Statistics'),
        closeOnClickOutside: true,
        closeOnEscape: true,
        withCloseButton: true,
        classNames: {
          modal: 'w-[100%] max-w-[1400px]',
        },
        children: <StatisticsModal postId={id} />,
        size: '80%',
      });
    },
    [modal, t]
  );

  const openMissingRelease = useCallback(
    (id: string) => () => {
      modal.openModal({
        title: t('connect_post', 'Connect Post'),
        closeOnClickOutside: true,
        closeOnEscape: true,
        withCloseButton: true,
        classNames: {
          modal: 'w-[100%] max-w-[800px]',
        },
        children: (
          <MissingReleaseModal postId={id} onSuccess={mutate} />
        ),
        size: '60%',
      });
    },
    [modal, t, mutate]
  );

  const openPost = useCallback(
    (post: Post) => async () => {
      // opened before the request so popup blockers still see the click
      const tab = window.open('', '_blank');
      if (!tab) {
        return;
      }
      tab.opener = null;
      let release = {
        releaseURL: '',
        pending: true,
        unavailable: false,
        reconnect: false,
      };
      try {
        release = await Promise.race([
          fetch(`/posts/${post.id}/release-url`).then((r) => r.json()),
          timer(5000).then(() => release),
        ]);
      } catch (e) {}
      if (release.unavailable) {
        tab.close();
        toaster.show(
          t('post_has_no_public_link', 'This post has no public link'),
          'warning'
        );
        return;
      }
      if (release.reconnect) {
        tab.close();
        toaster.show(
          t(
            'post_link_reconnect_channel',
            'Reconnect this channel to open the post link'
          ),
          'warning'
        );
        return;
      }
      // the platform has not released the post link yet, or the request
      // failed or took too long
      if (release.pending) {
        tab.close();
        toaster.show(
          t(
            'post_link_not_ready',
            'The post link is not available yet, please try again in a minute'
          ),
          'warning'
        );
        return;
      }
      // multi-target posts (several subreddits / communities / channels)
      // join their URLs with commas: open the first one
      tab.location.href = (release.releaseURL || post.releaseURL).split(',')[0];
    },
    [fetch, toaster, t]
  );

  return { editPost, deletePost, copyDebugJson, openStatistics, openMissingRelease, openPost };
};

// A day view slot is a minute of the user's day, on the day in view
const slotDate = (startDate: string, time: number) =>
  newDayjs(startDate)
    .hour(Math.floor(time / 60))
    .minute(time % 60);

// One day view slot. Memoized, so the now line's minute tick doesn't re-render the slots
const DaySlotColumn: FC<{ option: any[]; startDate: string }> = memo(
  ({ option, startDate }) => {
    const calendar = useCalendar();
    return (
      <CalendarContext.Provider
        value={{
          ...calendar,
          integrations: uniqBy(
            option.flatMap((p) => p.integration),
            (p) => p.id
          ),
        }}
      >
        <CalendarColumn getDate={slotDate(startDate, option[0].time)} />
      </CalendarContext.Provider>
    );
  }
);

export const DayView = () => {
  const calendar = useCalendar();
  const { integrations, posts, postDates, startDate } = calendar;

  // Set dayjs locale based on current language
  const currentLanguage = i18next.resolvedLanguage || 'en';
  dayjs.locale(currentLanguage);

  const options = useMemo(() => {
    const day = newDayjs(startDate);
    // a recurring post comes with all its occurrences, only this day's make slots
    const createdPosts = posts
      .filter(
        (post) =>
          postDates.get(post).format('YYYY-MM-DD') === day.format('YYYY-MM-DD')
      )
      .map((post) => {
        const date = postDates.get(post);
        return {
          integration: integrations.filter(
            (i) => i.id === post.integration.id
          ),
          image: post?.integration?.picture || '',
          identifier: post?.integration?.providerIdentifier || '',
          id: post?.integration?.id || '',
          name: post?.integration?.name || '',
          time: date.hour() * 60 + date.minute(),
        };
      });
    // posting times are minutes of the UTC day, moved to the clock of the day
    // in view (on a DST change day, the ones before the change are an hour off)
    const offset = day.hour(12).utcOffset();
    return sortBy(
      Object.values(
        groupBy(
          [
            ...createdPosts,
            ...integrations.flatMap((p) =>
              p.time.flatMap((t) => ({
                integration: p,
                identifier: p?.identifier,
                name: p?.name,
                id: p?.id,
                image: p?.picture,
                time: (((t?.time + offset) % 1440) + 1440) % 1440,
              }))
            ),
          ],
          (p: any) => p.time
        )
      ),
      (p) => p[0].time
    );
  }, [integrations, posts, postDates, startDate]);

  // the now line goes right before the first upcoming slot, only on today
  const now = useNow();
  const nowIndex = useMemo(() => {
    if (!options.length || !newDayjs(startDate).isSame(now, 'day')) {
      return -1;
    }
    const upcoming = options.findIndex((option) =>
      slotDate(startDate, option[0].time).isAfter(now)
    );
    return upcoming === -1 ? options.length : upcoming;
  }, [options, startDate, now]);

  return (
    <div className="flex flex-col flex-1 relative">
      <div className="absolute start-0 top-0 w-full h-full flex flex-col gap-[8px] overflow-auto scrollbar scrollbar-thumb-fifth scrollbar-track-transparent">
        {options.map((option, index) => (
          <Fragment key={option[0].time}>
            {index === nowIndex && <DayNowLine now={now} />}
            <div className="shrink-0 flex gap-[12px] mobile:gap-[8px]">
              <div className="w-[64px] mobile:w-[56px] shrink-0 pt-[14px] text-[13px] font-[500] tabular-nums whitespace-nowrap text-newTableText">
                {slotDate(startDate, option[0].time).format(
                  isUSCitizen() ? 'h:mm A' : 'HH:mm'
                )}
              </div>
              <div className="flex-1 min-w-0 flex">
                <DaySlotColumn option={option} startDate={startDate} />
              </div>
            </div>
          </Fragment>
        ))}
        {nowIndex === options.length && <DayNowLine now={now} />}
      </div>
    </div>
  );
};
export const WeekView = () => {
  const { startDate } = useCalendar();
  const phone = usePhone();

  const days = useMemo(() => {
    dayjs.locale(i18next.resolvedLanguage || 'en');
    const weekStart = newDayjs(startDate);
    return Array.from({ length: 7 }, (_, i) => weekStart.add(i, 'day'));
  }, [i18next.resolvedLanguage, startDate]);

  // seven columns don't fit a phone: a strip of days and the posts of one
  return phone ? (
    <WeekAgenda key={startDate} days={days} />
  ) : (
    <WeekGrid days={days} />
  );
};

const WeekGrid: FC<{ days: dayjs.Dayjs[] }> = ({ days }) => {
  const { startDate, posts, postDates, loading } = useCalendar();
  const scroller = useRef<HTMLDivElement>(null);
  const placed = useRef('');

  // open where the work is, not at midnight: a little before now in this week,
  // at the first post of any other week, else in the morning
  useLayoutEffect(() => {
    if (loading || placed.current === startDate || !scroller.current) {
      return;
    }
    placed.current = startDate;
    const now = newDayjs();
    const hour = days.some((day) => day.isSame(now, 'day'))
      ? now.hour() - 2
      : posts.length
      ? Math.min(...posts.map((post) => postDates.get(post).hour()))
      : 8;
    const row = scroller.current.querySelector<HTMLElement>(
      `[data-hour="${Math.max(0, hour)}"]`
    );
    if (row) {
      scroller.current.scrollTop = row.offsetTop - 56;
    }
  }, [loading, startDate, days, posts, postDates]);

  return (
    <div className="flex flex-col text-textColor flex-1">
      <div className="flex-1 relative rounded-[12px] border border-newTableBorder overflow-hidden">
        <div
          ref={scroller}
          className="grid [grid-template-columns:64px_repeat(7,_minmax(0,_1fr))] tablet:[grid-template-columns:56px_repeat(7,_minmax(104px,_1fr))] absolute h-full start-0 top-0 w-full overflow-auto scrollbar scrollbar-thumb-fifth scrollbar-track-transparent"
        >
          <div className="z-[21] bg-newBgColorInner h-[56px] sticky top-0 border-b border-newTableBorder" />
          {days.map((day) => {
            const today = day.isSame(newDayjs(), 'day');
            return (
              <div
                key={day.format('YYYY-MM-DD')}
                className="bg-newBgColorInner h-[56px] sticky top-0 z-[20] border-b border-s border-newTableBorder flex items-center gap-[8px] px-[10px]"
              >
                <div
                  className={clsx(
                    'h-[30px] min-w-[30px] px-[5px] rounded-full flex items-center justify-center text-[16px] font-[700] tabular-nums',
                    today && 'bg-btnPrimary text-white'
                  )}
                >
                  {day.date()}
                </div>
                <div
                  className={clsx(
                    'text-[13px] font-[500] truncate',
                    today ? 'text-textItemFocused' : 'text-newTableText'
                  )}
                >
                  {day.format('ddd')}
                </div>
              </div>
            );
          })}
          {hours.map((hour) => (
            <Fragment key={hour}>
              <div
                data-hour={hour}
                className="px-[8px] pt-[6px] text-end text-[12px] tabular-nums whitespace-nowrap text-newTableText border-b border-newTableBorder"
              >
                {convertTimeFormatBasedOnLocality(hour)}
              </div>
              {days.map((day) => (
                <div
                  key={`${day.format('YYYY-MM-DD')}-${hour}`}
                  className="relative min-w-0 border-b border-s border-newTableBorder"
                >
                  <CalendarColumn getDate={day.hour(hour).startOf('hour')} />
                </div>
              ))}
            </Fragment>
          ))}
          <WeekNowLine days={days} />
        </div>
      </div>
    </div>
  );
};

// The week on a phone: pick a day in the strip, its posts are listed below
const WeekAgenda: FC<{ days: dayjs.Dayjs[] }> = ({ days }) => {
  const t = useT();
  const { posts, postDates, loading, integrations } = useCalendar();
  const [picked, setPicked] = useState(() =>
    Math.max(
      0,
      days.findIndex((day) => day.isSame(newDayjs(), 'day'))
    )
  );
  const day = days[picked];
  const postsOf = useCallback(
    (date: dayjs.Dayjs) =>
      sortBy(
        posts.filter((post) => postDates.get(post).isSame(date, 'day')),
        (post) => postDates.get(post).valueOf()
      ),
    [posts, postDates]
  );
  const list = postsOf(day);
  const past = day.endOf('day').isBefore(newDayjs());
  const addPost = useAddPost(
    day.isSame(newDayjs(), 'day')
      ? newDayjs().add(1, 'hour').startOf('hour')
      : day.hour(10).startOf('hour')
  );
  const addProvider = useAddProvider();

  return (
    <div className="flex flex-col flex-1 min-w-0 gap-[16px] text-textColor">
      <div className="grid grid-cols-7">
        {days.map((date, index) => {
          const today = date.isSame(newDayjs(), 'day');
          const total = postsOf(date).length;
          const active = index === picked;
          return (
            <button
              type="button"
              key={date.format('YYYY-MM-DD')}
              onClick={() => setPicked(index)}
              aria-pressed={active}
              aria-label={`${date.format('dddd LL')}, ${total} ${t(
                'count_posts',
                'posts'
              )}`}
              className="flex flex-col items-center gap-[4px] py-[4px]"
            >
              <span className="text-[12px] font-[500] text-newTableText">
                {date.format('dd')}
              </span>
              <span
                className={clsx(
                  'w-[38px] h-[38px] rounded-full flex items-center justify-center text-[16px] font-[700] tabular-nums transition-colors',
                  active
                    ? 'bg-btnPrimary text-white'
                    : today && 'bg-boxFocused text-textItemFocused'
                )}
              >
                {date.date()}
              </span>
              <span className="h-[5px] flex gap-[3px]">
                {Array.from({ length: Math.min(total, 3) }, (_, dot) => (
                  <span
                    key={dot}
                    className="w-[5px] h-[5px] rounded-full bg-newTableTextFocused"
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-baseline justify-between gap-[12px]">
        <h2 className="text-[17px] font-[700]">{day.format('dddd, D MMMM')}</h2>
        {!!list.length && (
          <span className="text-[13px] text-newTableText">
            {list.length}{' '}
            {list.length === 1
              ? t('count_post', 'post')
              : t('count_posts', 'posts')}
          </span>
        )}
      </div>
      <div className="flex-1 min-h-[200px] relative">
        <div className="absolute inset-0 overflow-y-auto flex flex-col gap-[8px] pb-[72px]">
          {loading ? (
            [0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-[72px] shrink-0 rounded-[12px] bg-newColColor animate-pulse"
              />
            ))
          ) : list.length ? (
            list.map((post) => <PostRow key={post.id + post.publishDate} post={post} />)
          ) : (
            <div className="rounded-[12px] border border-dashed border-newSep py-[32px] px-[20px] flex flex-col items-center gap-[14px] text-center">
              <div className="text-[14px] text-newTableText">
                {past
                  ? t('nothing_was_posted', 'Nothing was posted on this day.')
                  : t('nothing_planned', 'Nothing planned for this day yet.')}
              </div>
              {!past && (
                <button
                  type="button"
                  onClick={integrations.length ? addPost : addProvider}
                  className="h-[44px] px-[18px] rounded-[10px] bg-btnSimple text-btnText text-[14px] font-[600] flex items-center gap-[8px]"
                >
                  <PlusIcon size={16} />
                  {integrations.length
                    ? t('plan_a_post', 'Plan a post')
                    : t('add_channel', 'Add Channel')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export const MonthView = () => {
  const { startDate } = useCalendar();
  const t = useT();

  // Use dayjs to get localized day names
  const localizedDays = useMemo(() => {
    const currentLanguage = i18next.resolvedLanguage || 'en';
    dayjs.locale(currentLanguage);

    const days = [];
    // Starting from Monday (1) to Sunday (7)
    for (let i = 1; i <= 7; i++) {
      days.push({
        name: newDayjs().day(i).format('dddd'),
        short: newDayjs().day(i).format('ddd'),
      });
    }
    return days;
  }, [i18next.resolvedLanguage]);

  const calendarDays = useMemo(() => {
    const monthStart = newDayjs(startDate);
    const currentMonth = monthStart.month();

    const startOfMonth = monthStart.startOf('month');

    // Calculate the day offset for Monday (isoWeekday() returns 1 for Monday)
    const startDayOfWeek = startOfMonth.isoWeekday(); // 1 for Monday, 7 for Sunday
    const daysBeforeMonth = startDayOfWeek - 1; // Days to show from the previous month

    // Get the start date (Monday of the first week that includes this month)
    const calendarStartDate = startOfMonth.subtract(daysBeforeMonth, 'day');

    // Create an array to hold the calendar days (6 weeks * 7 days = 42 days max)
    const calendarDays = [];
    let currentDay = calendarStartDate;
    for (let i = 0; i < 42; i++) {
      let label = 'current-month';
      if (currentDay.month() < currentMonth) label = 'previous-month';
      if (currentDay.month() > currentMonth) label = 'next-month';
      calendarDays.push({
        day: currentDay,
        label,
      });

      // Move to the next day
      currentDay = currentDay.add(1, 'day');
    }
    return calendarDays;
  }, [startDate]);

  return (
    <div className="flex flex-col text-textColor flex-1">
      <div className="flex-1 flex relative">
        {/* on phones the whole month fits the width, posts show as channel avatars */}
        <div className="grid grid-cols-7 tablet:[grid-template-columns:repeat(7,_minmax(104px,_1fr))] mobile:!grid-cols-7 [grid-template-rows:40px] mobile:[grid-template-rows:32px] auto-rows-min rounded-[12px] border border-newTableBorder absolute start-0 top-0 overflow-auto w-full h-full scrollbar scrollbar-thumb-fifth scrollbar-track-transparent">
          {localizedDays.map((day, index) => (
            <div
              key={day.name}
              className={clsx(
                'z-[20] px-[10px] mobile:px-0 bg-newBgColorInner flex mobile:justify-center items-center sticky top-0 border-b border-newTableBorder text-[13px] mobile:text-[12px] font-[500] text-newTableText',
                index > 0 && 'border-s'
              )}
            >
              <div className="mobile:hidden">{day.name}</div>
              <div className="hidden mobile:block">{day.short}</div>
            </div>
          ))}
          {calendarDays.map((date, index) => (
            <div
              key={index}
              className={clsx(
                'flex min-w-0 min-h-[116px] mobile:min-h-[64px] border-b border-newTableBorder',
                index % 7 > 0 && 'border-s',
                date.label !== 'current-month' && 'opacity-50'
              )}
            >
              <CalendarColumn
                getDate={newDayjs(date.day).endOf('day')}
                randomHour={true}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// A post as a wide row with all its actions, in the list and on phones
const PostRow: FC<{ post: any }> = ({ post }) => {
  const user = useUser();
  const { integrations } = useCalendar();
  const {
    editPost,
    deletePost,
    copyDebugJson,
    openStatistics,
    openMissingRelease,
    openPost,
  } = usePostActions();
  return (
    <CalendarItem
      display="day"
      isBeforeNow={false}
      date={fromUtc(post.publishDate)}
      state={post.state}
      statistics={openStatistics(post.id)}
      missingRelease={openMissingRelease(post.id)}
      openPost={openPost(post)}
      editPost={editPost(post, false)}
      duplicatePost={editPost(post, true)}
      copyDebugJson={user?.isSuperAdmin ? copyDebugJson(post) : undefined}
      post={post}
      integrations={integrations}
      deletePost={deletePost(post)}
    />
  );
};
export const ListView = () => {
  const t = useT();
  const { loading, listPosts, listState, reloadCalendarView } = useCalendar();
  const deleter = useDeletePublished(listPosts, reloadCalendarView);
  const emptyMessage =
    listState === 'scheduled'
      ? t('no_upcoming_posts', 'No upcoming posts scheduled')
      : listState === 'draft'
      ? t('no_draft_posts', 'No draft posts')
      : listState === 'published'
      ? t('no_published_posts', 'No published posts')
      : t('no_posts', 'No posts');

  // Group posts by date
  const groupedPosts = useMemo(() => {
    const groups: { [key: string]: any[] } = {};
    listPosts.forEach((post) => {
      const dateKey = fromUtc(post.publishDate).format('YYYY-MM-DD');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(post);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [listPosts]);

  if (loading) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="text-textColor">{t('loading', 'Loading...')}</div>
      </div>
    );
  }

  if (listPosts.length === 0) {
    return (
      <div className="flex flex-col flex-1 items-center justify-center">
        <div className="text-newTableText text-[15px]">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[10px] flex-1 relative">
      <div className="absolute start-0 top-0 w-full h-full flex flex-col overflow-auto scrollbar scrollbar-thumb-fifth scrollbar-track-newBgColor">
        <DeletePublishedBar state={deleter} />
        {groupedPosts.map(([dateKey, datePosts]) => (
          <Fragment key={dateKey}>
            <h2 className="sticky top-0 z-[17] bg-newBgColorInner text-[15px] text-textColor font-[700] pt-[8px] pb-[10px]">
              {newDayjs(dateKey).format(isUSCitizen() ? 'dddd, MMMM D, YYYY' : 'dddd, D MMMM YYYY')}
            </h2>
            <div className="flex flex-col gap-[8px] mb-[20px]">
              {datePosts.map((post) => {
                const picking =
                  deleter.selecting && canDeletePublished(post);
                const checked = deleter.selected.includes(post);
                return (
                  <div key={post.id} className="flex items-center gap-[10px]">
                    {picking && (
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        aria-label={t('select_post', 'Select post')}
                        disabled={!!deleter.progress}
                        className="p-[8px] -m-[8px] me-0"
                        onClick={() => deleter.toggle(post.group)}
                      >
                        <Tick checked={checked} />
                      </button>
                    )}
                    <div
                      className="flex-1 min-w-0"
                      // while selecting, a tap on the post selects it instead of opening it
                      onClickCapture={
                        picking
                          ? (event) => {
                              event.stopPropagation();
                              if (!deleter.progress) {
                                deleter.toggle(post.group);
                              }
                            }
                          : undefined
                      }
                    >
                      <PostRow post={post} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
};

export const Calendar = () => {
  const { display } = useCalendar();
  return (
    <>
      {display === 'list' ? (
        <ListView />
      ) : display === 'day' ? (
        <DayView />
      ) : display === 'week' ? (
        <WeekView />
      ) : (
        <MonthView />
      )}
    </>
  );
};
// Opens the composer on a date, after the choice of a set when there are any
const useAddPost = (getDate: dayjs.Dayjs, randomHour?: boolean) => {
  const t = useT();
  const modal = useModals();
  const {
    integrations: groupPages,
    allIntegrations,
    sets,
    signature,
    reloadCalendarView,
  } = useCalendar();
  return useCallback(async () => {
    const set: any = !sets.length
      ? undefined
      : await new Promise((resolve) => {
          modal.openModal({
            title: t('set_choose', 'Start from a set'),
            size: '440px',
            closeOnClickOutside: true,
            askClose: false,
            closeOnEscape: true,
            withCloseButton: true,
            onClose: () => resolve('exit'),
            children: (
              <SetSelectionModal
                sets={sets}
                onSelect={(selectedSet) => {
                  resolve(selectedSet);
                  modal.closeAll();
                }}
                onContinueWithoutSet={() => {
                  resolve(undefined);
                  modal.closeAll();
                }}
              />
            ),
          });
        });

    if (set === 'exit') return;
    // a set can hold Pages of another group
    const integrations = set ? allIntegrations : groupPages;

    modal.openModal({
      id: 'add-edit-modal',
      closeOnClickOutside: false,
      removeLayout: true,
      closeOnEscape: false,
      withCloseButton: false,
      askClose: true,
      fullScreen: true,
      classNames: {
        modal: 'w-[100%] max-w-[1400px] text-textColor',
      },
      children: (
        <AddEditModal
          allIntegrations={integrations.map((p) => ({
            ...p,
          }))}
          integrations={integrations.slice(0).map((p) => ({
            ...p,
          }))}
          mutate={reloadCalendarView}
          {...(signature?.id && !set
            ? {
                onlyValues: [
                  {
                    content: '\n' + signature.content,
                  },
                ],
              }
            : {})}
          date={
            randomHour
              ? getDate.hour(Math.floor(Math.random() * 24))
              : getDate.format('YYYY-MM-DDTHH:mm:ss') ===
                newDayjs().startOf('hour').format('YYYY-MM-DDTHH:mm:ss')
              ? newDayjs().add(10, 'minute')
              : getDate
          }
          {...(set?.content ? { set: JSON.parse(set.content) } : {})}
          reopenModal={() => ({})}
        />
      ),
      size: '80%',
    });
  }, [groupPages, allIntegrations, getDate, sets, signature]);
};

export const CalendarColumn: FC<{
  getDate: dayjs.Dayjs;
  randomHour?: boolean;
}> = memo((props) => {
  const t = useT();

  const { getDate, randomHour } = props;
  const user = useUser();
  const {
    integrations,
    posts,
    postDates,
    changeDate,
    display,
    reloadCalendarView,
    loading,
    currentHour,
  } = useCalendar();
  const modal = useModals();
  const fetch = useFetch();

  // Use shared post actions hook
  const { editPost, deletePost, copyDebugJson, openStatistics, openMissingRelease, openPost } = usePostActions();
  const postList = useMemo(() => {
    if (display === 'week') {
      const start = getDate.startOf('hour').valueOf();
      const end = getDate.endOf('hour').valueOf();
      return posts.filter((post) => {
        const time = postDates.get(post).valueOf();
        return time >= start && time < end;
      });
    }
    const format = display === 'day' ? 'YYYY-MM-DD HH:mm' : 'DD/MM/YYYY';
    const cell = getDate.format(format);
    return posts.filter(
      (post) => postDates.get(post).format(format) === cell
    );
  }, [posts, postDates, display, getDate]);
  const [showAll, setShowAll] = useState(false);
  const showAllFunc = useCallback(() => {
    setShowAll(true);
  }, []);
  const showLessFunc = useCallback(() => {
    setShowAll(false);
  }, []);
  const list = useMemo(() => {
    if (showAll) {
      return postList;
    }
    return postList.slice(0, 3);
  }, [postList, showAll]);

  // currentHour comes from one shared clock, so passed hours get blocked
  // while the calendar stays open
  const isBeforeNow = useMemo(
    () => getDate.startOf('hour').isBefore(currentHour),
    [getDate, currentHour]
  );

  const [{ canDrop }, drop] = useDrop(() => ({
    accept: 'post',
    drop: async (item: any) => {
      if (isBeforeNow) return;

      // Find the post to check its state
      const post = posts.find((p) => p.id === item.id);
      let action: 'schedule' | 'update' = 'schedule';

      // Check if post is already published or queued in the past
      if (
        post &&
        (post.state === 'PUBLISHED' ||
          (post.state === 'QUEUE' && dayjs().isAfter(dayjs.utc(post.publishDate))))
      ) {
        const whatToDo = await new Promise<'schedule' | 'update' | 'cancel'>(
          (resolve) => {
            modal.openModal({
              title: t('what_do_you_want_to_do', 'What do you want to do?'),
              children: (
                <div className="flex flex-col">
                  <div className="text-[20px] mb-[20px]">
                    {t(
                      'post_already_published_republish_warning',
                      'This post was already published. Republishing will publish it again to'
                    )}{' '}
                    {post.integration?.name}{' '}
                    {t('republish_at', 'at')} {getDate.format('DD/MM/YYYY HH:mm')}.
                    {(!!item.interval || !!post.intervalInDays) && (
                      <div className="mt-[10px]">
                        {t(
                          'republish_recurring_note',
                          'This is a recurring post: your changes apply to all future recurrences starting now.'
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex w-full gap-[10px]">
                    <div className="flex-1 flex">
                      <Button
                        type="button"
                        className="flex-1"
                        onClick={() => {
                          modal.closeAll();
                          resolve('update');
                        }}
                      >
                        {t('just_update_post_details', 'Just update the post details')}
                      </Button>
                    </div>
                    <div className="flex-1 flex">
                      <Button
                        type="button"
                        className="flex-1"
                        onClick={() => {
                          modal.closeAll();
                          resolve('schedule');
                        }}
                      >
                        {t('reschedule_post', 'Reschedule the post')}
                      </Button>
                    </div>
                  </div>
                </div>
              ),
              onClose: () => resolve('cancel'),
            });
          }
        );

        if (whatToDo === 'cancel') {
          return;
        }
        action = whatToDo;
      }

      if (!item.interval) {
        changeDate(item.id, getDate);
      }
      const { status } = await fetch(`/posts/${item.id}/date`, {
        method: 'PUT',
        body: JSON.stringify({
          date: getDate.utc().format('YYYY-MM-DDTHH:mm:ss'),
          action,
        }),
      });
      if (status !== 500) {
        if (item.interval || action === 'schedule') {
          reloadCalendarView();
          return;
        }
        return;
      }
    },
    collect: (monitor) => ({
      canDrop: isBeforeNow ? false : !!monitor.canDrop() && !!monitor.isOver(),
    }),
  }), [posts, isBeforeNow]);

  const addModal = useAddPost(getDate, randomHour);

  const addProvider = useAddProvider();
  const month = display === 'month';
  const day = display === 'day';
  return (
    <div
      className={clsx(
        'flex flex-col w-full min-w-0 min-h-full relative',
        isBeforeNow && !day && 'repeated-strip',
        loading && 'animate-pulse'
      )}
      ref={drop as any}
    >
      {month && (
        <div className="pt-[6px] px-[6px] mobile:px-0 mobile:pt-[4px] flex mobile:justify-center">
          {/* every day number gets the same box so only today's is filled */}
          <div
            className={clsx(
              'h-[26px] min-w-[26px] px-[5px] mobile:h-[22px] mobile:min-w-[22px] rounded-full flex items-center justify-center text-[13px] mobile:text-[12px] font-[600] tabular-nums',
              getDate.isSame(currentHour, 'day')
                ? 'bg-btnPrimary text-white'
                : isBeforeNow && 'text-newTableText'
            )}
          >
            {getDate.date()}
          </div>
        </div>
      )}
      <div
        className={clsx(
          'relative flex flex-col flex-1 gap-[4px]',
          !day && 'p-[4px]',
          display === 'week' && 'min-h-[52px]',
          month && 'mobile:p-[2px] mobile:items-center',
          canDrop &&
            'rounded-[8px] bg-boxFocused ring-2 ring-inset ring-btnPrimary'
        )}
      >
        {list.map((post) => (
          <CalendarItem
            key={post.id + post.publishDate}
            display={display as 'day' | 'week' | 'month'}
            isBeforeNow={isBeforeNow}
            date={getDate}
            state={post.state}
            statistics={openStatistics(post.id)}
            missingRelease={openMissingRelease(post.id)}
            openPost={openPost(post)}
            editPost={editPost(post, false)}
            duplicatePost={editPost(post, true)}
            copyDebugJson={user?.isSuperAdmin ? copyDebugJson(post) : undefined}
            post={post}
            integrations={integrations}
            deletePost={deletePost(post)}
          />
        ))}
        {postList.length > 3 && (
          <button
            type="button"
            className="h-[24px] shrink-0 rounded-[6px] text-[12px] font-[600] text-textItemFocused hover:bg-boxFocused"
            onClick={showAll ? showLessFunc : showAllFunc}
          >
            <span className={clsx(month && 'mobile:hidden')}>
              {showAll
                ? t('show_fewer', 'Show fewer')
                : `${postList.length - 3} ${t('more_posts', 'more')}`}
            </span>
            {month && (
              <span className="hidden mobile:inline">
                {showAll ? (
                  <ChevronUpIcon size={16} />
                ) : (
                  `+${postList.length - 3}`
                )}
              </span>
            )}
          </button>
        )}
        {isBeforeNow
          ? day &&
            !postList.length && (
              <div className="h-[48px] flex items-center px-[12px] rounded-[10px] repeated-strip text-[13px] text-newTableText">
                {t('no_post_went_out', 'No post went out')}
              </div>
            )
          : (day || !loading) && (
              <button
                type="button"
                aria-label={t('plan_a_post', 'Plan a post')}
                onClick={integrations.length ? addModal : addProvider}
                className={clsx(
                  'flex items-center text-textItemBlur transition-colors',
                  day
                    ? 'h-[48px] px-[12px] gap-[8px] rounded-[10px] border border-dashed border-newSep text-[13px] font-[500] hover:border-btnPrimary hover:text-textItemFocused hover:bg-boxHover'
                    : 'flex-1 w-full min-h-[24px] justify-center rounded-[8px] opacity-0 hover:opacity-100 focus-visible:opacity-100 hover:bg-boxFocused text-textItemFocused'
                )}
              >
                <PlusIcon size={16} />
                {day && (
                  <>
                    <span className="flex-1 text-start">
                      {t('plan_a_post', 'Plan a post')}
                    </span>
                    <span className="flex -space-x-[6px] rtl:space-x-reverse">
                      {integrations.slice(0, 6).map((channel) => (
                        <SafeImage
                          key={channel.id}
                          src={channel.picture || '/no-picture.jpg'}
                          className="rounded-full border-2 border-newBgColorInner w-[24px] h-[24px]"
                          alt={channel.name}
                          width={24}
                          height={24}
                        />
                      ))}
                    </span>
                  </>
                )}
              </button>
            )}
      </div>
    </div>
  );
});
export const CalendarItem: FC<{
  date: dayjs.Dayjs;
  isBeforeNow: boolean;
  editPost: () => void;
  duplicatePost: () => void;
  copyDebugJson?: () => void;
  deletePost: () => void;
  statistics: () => void;
  missingRelease?: () => void;
  openPost: () => void;
  integrations: Integrations[];
  state: State;
  display: 'day' | 'week' | 'month';
  post: Post & {
    integration: Integration;
    tags: {
      tag: Tags;
    }[];
  };
}> = memo((props) => {
  const t = useT();
  const {
    editPost,
    statistics,
    duplicatePost,
    copyDebugJson,
    post,
    date,
    isBeforeNow,
    state,
    display,
    deletePost,
    missingRelease,
    openPost,
    integrations,
  } = props;
  const { disableXAnalytics } = useVariables();
  const user = useUser();
  const reconnectSuggested = useReconnectSuggested('calendar');
  const channel = integrations.find((p) => p.id === post.integration?.id);
  const canReconnect = !!suggestedFeatures('calendar', channel).length;
  const showCreationMethodBadge =
    user?.impersonate &&
    post.creationMethod &&
    post.creationMethod !== 'UNKNOWN';
  const preview = useCallback(() => {
    window.open(`/p/` + post.id + '?share=true', '_blank');
  }, [post]);
  const [{ opacity }, dragRef] = useDrag(
    () => ({
      type: 'post',
      item: {
        id: post.id,
        interval: !!post.intervalInDays,
        date,
      },
      collect: (monitor) => ({
        opacity: monitor.isDragging() ? 0 : 1,
      }),
    }),
    []
  );
  const released = state === 'PUBLISHED' || state === 'ERROR';
  const hasStatistics =
    released &&
    !!post.releaseId &&
    !(post.integration.providerIdentifier === 'x' && disableXAnalytics) &&
    (post.releaseId !== 'missing' || !!missingRelease);

  const actions: PostMenuAction[] = [
    { icon: <EditPost />, label: t('edit', 'Edit'), onClick: editPost },
    ...(released &&
    !post.intervalInDays &&
    post.releaseURL?.startsWith('http')
      ? [
          {
            icon: <OpenPost />,
            label: t('open_post', 'Open post'),
            onClick: openPost,
          },
        ]
      : []),
    ...(hasStatistics
      ? [
          {
            icon: <Statistics />,
            label: t('statistics', 'Statistics'),
            onClick:
              post.releaseId === 'missing' ? missingRelease! : statistics,
          },
        ]
      : []),
    { icon: <Preview />, label: t('preview', 'Preview'), onClick: preview },
    {
      icon: <Duplicate />,
      label: t('duplicate', 'Duplicate'),
      onClick: duplicatePost,
    },
    ...(copyDebugJson
      ? [
          {
            icon: <CopyDebug />,
            label: t('copy_debug_json', 'Copy Debug JSON'),
            onClick: copyDebugJson,
          },
        ]
      : []),
    {
      icon: <DeletePost />,
      label: t('delete', 'Delete'),
      onClick: deletePost,
      danger: true,
    },
  ];

  const wide = display === 'day';
  const tag = post?.tags?.[0]?.tag;
  const text =
    stripHtmlValidation('none', post.content, false, true, false) ||
    t('no_content', 'no content');
  const time = fromUtc(post.publishDate).format(
    isUSCitizen() ? 'h:mm A' : 'HH:mm'
  );

  const avatar = (
    <div className="relative shrink-0">
      <img
        className={clsx(
          'object-cover',
          wide
            ? 'w-[36px] h-[36px] rounded-[8px]'
            : 'w-[18px] h-[18px] rounded-[5px]',
          display === 'month' &&
            'mobile:w-[22px] mobile:h-[22px] mobile:rounded-[6px]'
        )}
        alt=""
        src={post.integration.picture! || '/no-picture.jpg'}
      />
      {wide && (
        <PlatformIcon
          identifier={post.integration?.providerIdentifier}
          size={16}
          className="absolute z-10 -bottom-[4px] -end-[4px]"
          iconClassName="w-[16px] h-[16px] rounded-full border-2 border-newColColor"
          markClassName="bg-newColColor"
        />
      )}
    </div>
  );

  // what happened to the post, next to its time: an icon and a word for
  // screen readers, the colour only supports it
  const status = (
    <>
      {state === 'PUBLISHED' && (
        <span
          className="text-ok shrink-0"
          role="img"
          aria-label={t('published', 'Published')}
          data-tooltip-id="tooltip"
          data-tooltip-content={t('published', 'Published')}
        >
          <CheckmarkIcon width={12} height={12} />
        </span>
      )}
      {state === 'ERROR' && (
        <span
          role="img"
          aria-label={t('not_published', 'Not published')}
          className="shrink-0 w-[15px] h-[15px] rounded-full bg-bad text-newBgColorInner flex items-center justify-center text-[11px] leading-none font-[800]"
          data-tooltip-id="tooltip"
          data-tooltip-class-name="!max-w-[400px] break-words"
          data-tooltip-content={
            post.error || 'An error occurred while publishing this post'
          }
        >
          !
        </span>
      )}
      {state === 'DRAFT' && (
        <span className="shrink-0 text-newTableText font-[500]">
          {t('draft', 'Draft')}
        </span>
      )}
      {!!post.note && (
        <span
          className={clsx(
            'shrink-0 w-[15px] h-[15px] rounded-full bg-btnPrimary text-white flex items-center justify-center text-[10px] leading-none font-[700]',
            canReconnect && 'cursor-pointer'
          )}
          data-tooltip-id="tooltip"
          data-tooltip-class-name="!max-w-[400px] break-words"
          data-tooltip-content={
            post.note +
            (canReconnect
              ? ' ' +
                t(
                  'reconnect_to_fix_note',
                  'Reconnecting the channel is required to fix this for future posts, click this icon to reconnect.'
                )
              : '')
          }
          onClick={
            channel && canReconnect
              ? (e) => {
                  e.stopPropagation();
                  reconnectSuggested(channel)();
                }
              : undefined
          }
        >
          i
        </span>
      )}
    </>
  );

  return (
    <div
      // @ts-ignore
      ref={dragRef}
      role="button"
      tabIndex={0}
      aria-label={`${time}, ${post.integration?.name}: ${text}`}
      onClick={editPost}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          editPost();
        }
      }}
      className={clsx(
        'group/post relative w-full min-w-0 shrink-0 flex text-start text-textColor cursor-pointer transition-colors border',
        state === 'DRAFT'
          ? 'border-dashed border-newSep bg-transparent hover:bg-boxHover'
          : 'bg-newColColor hover:border-newSep',
        state === 'ERROR' ? 'border-bad' : state !== 'DRAFT' && 'border-transparent',
        wide
          ? 'items-center gap-[12px] p-[12px] rounded-[12px]'
          : 'flex-col gap-[3px] p-[6px] rounded-[8px]',
        display === 'month' &&
          'mobile:w-auto mobile:p-[2px] mobile:rounded-[8px]'
      )}
      style={{ opacity }}
    >
      {showCreationMethodBadge && (
        <div className="absolute -bottom-[4px] -right-[4px] z-10">
          <CreationMethodBadge
            creationMethod={post.creationMethod}
            ringColor="var(--new-bgColor)"
          />
        </div>
      )}
      {wide ? (
        <>
          {avatar}
          <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
            <div className="text-[14px] leading-[20px] font-[500] line-clamp-1 mobile:line-clamp-2 break-words">
              {text}
            </div>
            <div className="flex items-center gap-[8px] text-[12px] leading-[16px] text-newTableText min-w-0">
              <span className="tabular-nums font-[600] text-textColor shrink-0">
                {time}
              </span>
              {status}
              <span className="truncate">{post.integration?.name}</span>
              {post.tags.map((p) => (
                <span
                  key={p.tag.id}
                  className="mobile:hidden shrink-0 flex items-center gap-[5px]"
                >
                  <span
                    className="w-[8px] h-[8px] rounded-full"
                    style={{ backgroundColor: p.tag.color }}
                  />
                  {p.tag.name}
                </span>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="flex items-center gap-[5px] min-w-0 text-[12px] leading-[18px]">
            {avatar}
            <span
              className={clsx(
                'flex items-center gap-[5px] min-w-0',
                display === 'month' && 'mobile:hidden'
              )}
            >
              <span className="tabular-nums font-[600] whitespace-nowrap">
                {time}
              </span>
              {status}
              {tag && (
                <span
                  className="w-[8px] h-[8px] rounded-full shrink-0"
                  style={{ backgroundColor: tag.color }}
                  data-tooltip-id="tooltip"
                  data-tooltip-content={post.tags
                    .map((p) => p.tag.name)
                    .join(', ')}
                />
              )}
            </span>
          </div>
          <div
            className={clsx(
              'text-[12px] leading-[16px] break-words',
              display === 'month'
                ? 'line-clamp-1 mobile:hidden'
                : 'line-clamp-2'
            )}
          >
            {text}
          </div>
        </>
      )}
      <PostMenu
        actions={actions}
        title={text}
        className={clsx(
          !wide &&
            'absolute top-[4px] end-[4px] bg-newColColor opacity-0 group-hover/post:opacity-100 focus-visible:opacity-100',
          display === 'month' && 'mobile:hidden'
        )}
      />
    </div>
  );
});
const DebugJsonModal: FC<{ post: any }> = ({ post }) => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { closeCurrent } = useModals();

  const copyPostId = useCallback(() => {
    copy(post.id);
    toaster.show(
      t('post_id_copied', 'Post ID copied to clipboard'),
      'success'
    );
    closeCurrent();
  }, [post, toaster, t, closeCurrent]);

  const copyJson = useCallback(async () => {
    try {
      const data = await (
        await fetch(`/posts/group/${post.group}/debug-export`)
      ).json();
      copy(JSON.stringify(data, null, 2));
      toaster.show(
        t('debug_json_copied', 'Debug JSON copied to clipboard'),
        'success'
      );
      closeCurrent();
    } catch {
      toaster.show(
        t('debug_json_copy_failed', 'Failed to copy debug data'),
        'warning'
      );
    }
  }, [fetch, post, toaster, t, closeCurrent]);

  return (
    <div className="flex flex-col gap-[16px] p-[16px]">
      <div className="text-textColor text-[14px]">
        {t('debug_choose_copy', 'Choose what you want to copy')}
      </div>
      <div className="flex gap-[10px]">
        <Button onClick={copyPostId}>
          {t('copy_post_id', 'Copy post id')}
        </Button>
        <Button secondary onClick={copyJson}>
          {t('copy_debug_json', 'Copy Debug JSON')}
        </Button>
      </div>
    </div>
  );
};
const CopyDebug = () => {
  const t = useT();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-tooltip-id="tooltip"
      data-tooltip-content={t('copy_debug_json', 'Copy Debug JSON')}
    >
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
};
const EditPost = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
);

const Duplicate = () => {
  const t = useT();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 32 32"
      fill="none"
      data-tooltip-id="tooltip"
      data-tooltip-content={t('duplicate_post', 'Duplicate Post')}
    >
      <path
        d="M27 5H9C8.46957 5 7.96086 5.21071 7.58579 5.58579C7.21071 5.96086 7 6.46957 7 7V9H5C4.46957 9 3.96086 9.21071 3.58579 9.58579C3.21071 9.96086 3 10.4696 3 11V25C3 25.5304 3.21071 26.0391 3.58579 26.4142C3.96086 26.7893 4.46957 27 5 27H23C23.5304 27 24.0391 26.7893 24.4142 26.4142C24.7893 26.0391 25 25.5304 25 25V23H27C27.5304 23 28.0391 22.7893 28.4142 22.4142C28.7893 22.0391 29 21.5304 29 21V7C29 6.46957 28.7893 5.96086 28.4142 5.58579C28.0391 5.21071 27.5304 5 27 5ZM23 11V13H5V11H23ZM23 25H5V15H23V25ZM27 21H25V11C25 10.4696 24.7893 9.96086 24.4142 9.58579C24.0391 9.21071 23.5304 9 23 9H9V7H27V21Z"
        fill="currentColor"
      />
    </svg>
  );
};
const Preview = () => {
  const t = useT();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 32 32"
      fill="none"
      data-tooltip-id="tooltip"
      data-tooltip-content={t('preview_post', 'Preview Post')}
    >
      <path
        d="M30.9137 15.595C30.87 15.4963 29.8112 13.1475 27.4575 10.7937C24.3212 7.6575 20.36 6 16 6C11.64 6 7.67874 7.6575 4.54249 10.7937C2.18874 13.1475 1.12499 15.5 1.08624 15.595C1.02938 15.7229 1 15.8613 1 16.0012C1 16.1412 1.02938 16.2796 1.08624 16.4075C1.12999 16.5062 2.18874 18.8538 4.54249 21.2075C7.67874 24.3425 11.64 26 16 26C20.36 26 24.3212 24.3425 27.4575 21.2075C29.8112 18.8538 30.87 16.5062 30.9137 16.4075C30.9706 16.2796 31 16.1412 31 16.0012C31 15.8613 30.9706 15.7229 30.9137 15.595ZM16 24C12.1525 24 8.79124 22.6012 6.00874 19.8438C4.86704 18.7084 3.89572 17.4137 3.12499 16C3.89551 14.5862 4.86686 13.2915 6.00874 12.1562C8.79124 9.39875 12.1525 8 16 8C19.8475 8 23.2087 9.39875 25.9912 12.1562C27.1352 13.2912 28.1086 14.5859 28.8812 16C27.98 17.6825 24.0537 24 16 24ZM16 10C14.8133 10 13.6533 10.3519 12.6666 11.0112C11.6799 11.6705 10.9108 12.6075 10.4567 13.7039C10.0026 14.8003 9.88377 16.0067 10.1153 17.1705C10.3468 18.3344 10.9182 19.4035 11.7573 20.2426C12.5965 21.0818 13.6656 21.6532 14.8294 21.8847C15.9933 22.1162 17.1997 21.9974 18.2961 21.5433C19.3924 21.0892 20.3295 20.3201 20.9888 19.3334C21.6481 18.3467 22 17.1867 22 16C21.9983 14.4092 21.3657 12.884 20.2408 11.7592C19.1159 10.6343 17.5908 10.0017 16 10ZM16 20C15.2089 20 14.4355 19.7654 13.7777 19.3259C13.1199 18.8864 12.6072 18.2616 12.3045 17.5307C12.0017 16.7998 11.9225 15.9956 12.0768 15.2196C12.2312 14.4437 12.6122 13.731 13.1716 13.1716C13.731 12.6122 14.4437 12.2312 15.2196 12.0769C15.9956 11.9225 16.7998 12.0017 17.5307 12.3045C18.2616 12.6072 18.8863 13.1199 19.3259 13.7777C19.7654 14.4355 20 15.2089 20 16C20 17.0609 19.5786 18.0783 18.8284 18.8284C18.0783 19.5786 17.0609 20 16 20Z"
        fill="currentColor"
      />
    </svg>
  );
};
const OpenPost = () => {
  const t = useT();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      data-tooltip-id="tooltip"
      data-tooltip-content={t('open_post', 'Open Post')}
    >
      <path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2Zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.93 8ZM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96ZM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26Zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.99 7.99 0 0 1 5.08 16Zm2.95-8H5.08a7.99 7.99 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8ZM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96ZM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2Zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56ZM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38Z"
        fill="currentColor"
      />
    </svg>
  );
};
export const Statistics = () => {
  const t = useT();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="15"
      height="15"
      viewBox="0 0 32 32"
      fill="none"
      data-tooltip-id="tooltip"
      data-tooltip-content={t('post_statistics', 'Post Statistics')}
    >
      <path
        d="M28 25H27V5C27 4.73478 26.8946 4.48043 26.7071 4.29289C26.5196 4.10536 26.2652 4 26 4H19C18.7348 4 18.4804 4.10536 18.2929 4.29289C18.1054 4.48043 18 4.73478 18 5V10H12C11.7348 10 11.4804 10.1054 11.2929 10.2929C11.1054 10.4804 11 10.7348 11 11V16H6C5.73478 16 5.48043 16.1054 5.29289 16.2929C5.10536 16.4804 5 16.7348 5 17V25H4C3.73478 25 3.48043 25.1054 3.29289 25.2929C3.10536 25.4804 3 25.7348 3 26C3 26.2652 3.10536 26.5196 3.29289 26.7071C3.48043 26.8946 3.73478 27 4 27H28C28.2652 27 28.5196 26.8946 28.7071 26.7071C28.8946 26.5196 29 26.2652 29 26C29 25.7348 28.8946 25.4804 28.7071 25.2929C28.5196 25.1054 28.2652 25 28 25ZM20 6H25V25H20V6ZM13 12H18V25H13V12ZM7 18H11V25H7V18Z"
        fill="currentColor"
      />
    </svg>
  );
};

export const DeletePost = () => {
  const t = useT();
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      data-tooltip-id="tooltip"
      data-tooltip-content={t('delete_post', 'Delete Post')}
    >
      <path
        d="M15 10V18H9V10H15ZM14 4H9.9L8.9 5H6V7H18V5H15L14 4ZM17 8H7V18C7 19.1 7.9 20 9 20H15C16.1 20 17 19.1 17 18V8Z"
        fill="currentColor"
      />
    </svg>
  );
};

// what is inside a set: its Pages and the start of its text
const setContent = (
  set: any,
  pages: Array<{ id: string; name: string; customer?: { id: string } }>
) => {
  try {
    const { posts } = JSON.parse(set.content);
    const ids = (posts || []).map((p: any) => p.integration?.id);
    return {
      pages: pages.filter((p) => ids.includes(p.id)),
      text: stripHtmlValidation(
        'normal',
        posts?.[0]?.value?.[0]?.content || '',
        true
      ).trim(),
    };
  } catch (err) {
    return { pages: [], text: '' };
  }
};

export const SetSelectionModal: FC<{
  sets: any[];
  onSelect: (set: any) => void;
  onContinueWithoutSet: () => void;
}> = ({ sets, onSelect, onContinueWithoutSet }) => {
  const t = useT();
  const { data: pages } = useIntegrationList();
  const { group } = useGroup();
  // the sets of the group first
  const list = useMemo(
    () =>
      sortBy(
        sets.map((set) => ({ set, ...setContent(set, pages || []) })),
        (p) =>
          !group || p.pages.some((page) => page.customer?.id === group) ? 0 : 1
      ),
    [sets, pages, group]
  );

  return (
    <div className="flex flex-col gap-[20px]">
      <p className="text-[15px] leading-[1.5] text-textItemBlur">
        {t(
          'set_choose_text',
          'A set fills in the Pages and text you saved before.'
        )}
      </p>
      <div className="flex flex-col gap-[8px] max-h-[50dvh] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-transparent">
        {list.map(({ set, pages: inSet, text }) => (
          <button
            type="button"
            key={set.id}
            onClick={() => onSelect(set)}
            className="min-h-[48px] px-[14px] py-[10px] text-start rounded-[10px] border border-newTableBorder hover:bg-boxHover transition-colors"
          >
            <span className="block text-[15px] font-[600]">{set.name}</span>
            {!!inSet.length && (
              <span className="block mt-[2px] text-[14px] text-textItemBlur truncate">
                {inSet.length > 3
                  ? t('set_pages_more', '{{pages}} and {{total}} more', {
                      pages: inSet
                        .slice(0, 2)
                        .map((p) => p.name)
                        .join(', '),
                      total: inSet.length - 2,
                      interpolation: { escapeValue: false },
                    })
                  : inSet.map((p) => p.name).join(', ')}
              </span>
            )}
            {!!text && (
              <span className="block mt-[2px] text-[14px] text-textItemBlur truncate">
                {text}
              </span>
            )}
          </button>
        ))}
      </div>
      <Button secondary={true} className="!h-[44px]" onClick={onContinueWithoutSet}>
        {t('set_start_empty', 'Start with an empty post')}
      </Button>
    </div>
  );
};
