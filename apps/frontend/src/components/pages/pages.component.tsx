'use client';

import React, { FC, useCallback, useContext, useMemo, useState } from 'react';
import useSWR from 'swr';
import dayjs from 'dayjs';
import clsx from 'clsx';
import { sortBy } from 'lodash';
import { useRouter } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import {
  fromUtc,
  newDayjs,
} from '@gitroom/frontend/components/layout/set.timezone';
import { EmptyState } from '@gitroom/frontend/components/ui/empty.state';
import { SearchIcon } from '@gitroom/frontend/components/ui/icons';
import {
  AddProviderButton,
  CustomVariables,
  useAddProvider,
  useExtensionConnect,
} from '@gitroom/frontend/components/launches/add.provider.component';
import {
  CalendarContext,
  Integrations,
} from '@gitroom/frontend/components/launches/calendar.context';
import { CustomerModal } from '@gitroom/frontend/components/launches/customer.modal';
import { Menu } from '@gitroom/frontend/components/launches/menu/menu';
import { TimeTable } from '@gitroom/frontend/components/launches/time.table';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';
import { isUSCitizen } from '@gitroom/frontend/components/launches/helpers/isuscitizen.utils';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useConnectResult } from '@gitroom/frontend/components/launches/helpers/use.connect.result';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { RenameGroup } from '@gitroom/frontend/components/groups/rename.group';

type Page = Integrations & {
  isCustomFields?: boolean;
  isChromeExtension?: boolean;
  customFields?: any[];
};

const waits = (page: Page) =>
  !page.disabled && (page.refreshNeeded || page.inBetweenSteps);

const useNextPosts = () => {
  const fetch = useFetch();
  const load = useCallback(async (path: string) => {
    const response = await fetch(path);
    if (!response.ok) {
      throw new Error('next posts');
    }
    return response.json();
  }, []);
  return useSWR<Record<string, string>>('/posts/next', load, {
    revalidateOnFocus: false,
  });
};

const usePageDates = () => {
  const t = useT();
  return {
    next: (value: string) => {
      const date = fromUtc(value);
      const time = date.format(isUSCitizen() ? 'h:mm A' : 'HH:mm');
      const days = date.startOf('day').diff(newDayjs().startOf('day'), 'day');
      if (days === 0) {
        return t('today_at', 'Today, {{time}}', { time });
      }
      if (days === 1) {
        return t('tomorrow_at', 'Tomorrow, {{time}}', { time });
      }
      return `${date.format(isUSCitizen() ? 'MMM D' : 'D MMM')}, ${time}`;
    },
    times: (page: Page) => {
      const times = page.time
        .map(({ time }) =>
          fromUtc(dayjs.utc().startOf('day').add(time, 'minutes')).format(
            'HH:mm'
          )
        )
        .sort();
      if (!times.length) {
        return t('posting_times_add', 'Add times');
      }
      return times.length > 3
        ? t('posting_times_total', '{{total}} times a day', {
            total: times.length,
          })
        : times.join(', ');
    },
  };
};

const Box: FC<{
  checked: boolean;
  some?: boolean;
  label: string;
  onChange: () => void;
}> = ({ checked, some, label, onChange }) => (
  // a larger area than the box itself, for fingers
  <label className="w-[32px] h-[44px] shrink-0 flex items-center justify-center cursor-pointer">
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => {
        if (el) {
          el.indeterminate = !checked && !!some;
        }
      }}
      onChange={onChange}
      className="w-[18px] h-[18px] accent-[#1f5eff] dark:[color-scheme:dark] cursor-pointer"
    />
  </label>
);

// one line of the list: the same columns in the heading and in every row
const columns =
  'grid items-center gap-x-[16px] grid-cols-[32px_minmax(160px,2.2fr)_minmax(110px,1.2fr)_minmax(145px,1.2fr)_minmax(125px,1fr)_minmax(125px,1fr)_40px] mobile:grid-cols-[32px_minmax(0,1fr)_44px] mobile:gap-x-[8px]';
const cellButton =
  'max-w-full h-[36px] -mx-[10px] px-[10px] rounded-[8px] text-start truncate hover:bg-btnSimple transition-colors';

export const PagesComponent = () => {
  const t = useT();
  const fetch = useFetch();
  const user = useUser();
  const router = useRouter();
  const modal = useModals();
  const calendar = useContext(CalendarContext);
  const dates = usePageDates();
  const connectExtension = useExtensionConnect();
  const reconnectSuggested = useReconnectSuggested('calendar');
  const { group, current, groups, setGroup } = useGroup();
  const { data, isLoading, mutate } = useIntegrationList();
  const { data: next, error: nextFailed, mutate: mutateNext } = useNextPosts();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  useConnectResult('/pages');

  const all: Page[] = data || [];
  const inGroup = useMemo(
    () => all.filter((p) => !group || p.customer?.id === group),
    [all, group]
  );
  const pages = useMemo(() => {
    const words = search.trim().toLowerCase();
    // what needs a person comes first, what is turned off last
    return sortBy(
      inGroup.filter((p) => p.name.toLowerCase().includes(words)),
      [(p) => (p.disabled ? 2 : waits(p) ? 0 : 1), (p) => p.name.toLowerCase()]
    );
  }, [inGroup, search]);
  const alone = all.filter((p) => !p.customer?.id).length;
  const enabled = all.filter((p) => !p.disabled).length;
  // only what is on screen can be moved
  const chosen = pages.filter((p) => selected.includes(p.id));

  const update = useCallback(() => {
    mutate();
    mutateNext();
  }, [mutate, mutateNext]);
  const connect = useAddProvider(update);

  const reconnect = useCallback(
    (page: any) => async () => {
      // these have no address to go to: the details are typed in again
      if (page.isCustomFields) {
        modal.openModal({
          title: t('custom_url', 'Custom URL'),
          withCloseButton: true,
          children: (
            <CustomVariables
              identifier={page.identifier}
              gotoUrl={(url: string) => router.push(url)}
              variables={page.customFields || []}
            />
          ),
        });
        return;
      }
      if (page.isChromeExtension) {
        await connectExtension(page.identifier, { refresh: page.internalId });
        return;
      }
      const { url } = await (
        await fetch(
          `/integrations/social/${page.identifier}?refresh=${page.internalId}`
        )
      ).json();
      window.location.href = url;
    },
    [t]
  );

  const move = (list: Page[]) => () =>
    modal.openModal({
      size: '440px',
      title:
        list.length > 1
          ? t('group_move_many', 'Move {{total}} Pages to a group', {
              total: list.length,
            })
          : t('group_move', 'Move to a group'),
      withCloseButton: true,
      closeOnEscape: true,
      closeOnClickOutside: true,
      children: (
        <CustomerModal
          integrations={list as any}
          onClose={() => {
            setSelected([]);
            mutate();
          }}
        />
      ),
    });

  const editTimes = (page: Page) => () =>
    modal.openModal({
      withCloseButton: true,
      closeOnEscape: false,
      closeOnClickOutside: false,
      askClose: true,
      size: '440px',
      title: t('posting_times', 'Posting times'),
      children: <TimeTable integration={page} mutate={mutate} />,
    });

  const rename = () =>
    modal.openModal({
      size: '440px',
      title: t('edit_group_name', 'Edit group name'),
      withCloseButton: true,
      closeOnEscape: true,
      closeOnClickOutside: true,
      children: (close: () => void) => (
        <RenameGroup
          id={current!.id}
          name={current!.name}
          close={close}
          onSave={mutate}
        />
      ),
    });

  const toggle = (id: string) => () =>
    setSelected((now) =>
      now.includes(id) ? now.filter((p) => p !== id) : [...now, id]
    );

  if (isLoading) {
    return (
      <div className="bg-newBgColorInner flex-1 flex items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  if (!all.length) {
    return (
      <div className="bg-newBgColorInner flex-1 flex">
        <EmptyState
          title={t('pages_empty', 'No Pages yet')}
          text={t(
            'pages_empty_text',
            'Connect the Facebook Pages you look after. You can add several at once.'
          )}
        >
          <AddProviderButton primary={true} update={update} />
        </EmptyState>
      </div>
    );
  }

  const state = (page: Page) => {
    const action = (label: string, onClick: () => void, danger = false) => (
      <button
        type="button"
        onClick={onClick}
        className={clsx(
          'h-[36px] px-[12px] rounded-[8px] text-[13px] font-[600] whitespace-nowrap',
          danger
            ? 'bg-btnPrimary text-white hover:brightness-110'
            : 'bg-btnSimple text-btnText hover:brightness-95'
        )}
      >
        {label}
      </button>
    );
    if (page.disabled) {
      return (
        <span className="text-textItemBlur">{t('page_off', 'Turned off')}</span>
      );
    }
    if (page.refreshNeeded) {
      return action(t('connect_again', 'Connect again'), reconnect(page), true);
    }
    if (page.inBetweenSteps) {
      return action(
        t('page_finish', 'Choose the Page'),
        () =>
          router.push(`/pages?added=${page.identifier}&continue=${page.id}`),
        true
      );
    }
    if (suggestedFeatures('calendar', page as any).length) {
      return action(
        t('page_renew', 'Renew connection'),
        reconnectSuggested(page as any)
      );
    }
    return t('page_connected', 'Connected');
  };

  const nextPost = (page: Page) =>
    next?.[page.id]
      ? dates.next(next[page.id])
      : nextFailed
      ? t('not_loaded', 'Not loaded')
      : next
      ? t('next_post_none', 'Nothing planned')
      : '';

  return (
    // the menu of a Page reads the list from here
    <CalendarContext.Provider
      value={{
        ...calendar,
        integrations: all,
        allIntegrations: all,
        reloadCalendarView: mutateNext,
      }}
    >
      <div className="bg-newBgColorInner flex-1 min-w-0 flex flex-col gap-[16px] p-[20px] mobile:px-[16px] mobile:py-[12px] text-[14px]">
        <div className="flex flex-wrap items-center gap-[8px]">
          <div className="flex-1 flex items-center gap-[8px] min-w-0 mobile:basis-full">
            {all.length > 8 ? (
              <div className="relative w-full max-w-[320px] mobile:max-w-none">
                <SearchIcon className="absolute start-[12px] top-[12px] text-textItemBlur pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('pages_search', 'Find a Page')}
                  aria-label={t('pages_search', 'Find a Page')}
                  className="w-full h-[44px] ps-[40px] pe-[12px] rounded-[10px] border border-newTableBorder bg-newBgColorInner text-[15px] outline-none focus:border-btnPrimary"
                />
              </div>
            ) : (
              <h2 className="text-[20px] mobile:text-[17px] font-[700] tracking-[-0.01em] tabular-nums truncate">
                {inGroup.length === 1
                  ? t('pages_one', '1 Page')
                  : t('pages_total', '{{total}} Pages', {
                      total: inGroup.length,
                    })}
              </h2>
            )}
            {current && (
              <button
                type="button"
                onClick={rename}
                className="shrink-0 h-[44px] px-[12px] rounded-[10px] font-[600] text-textItemBlur hover:text-newTextColor hover:bg-btnSimple"
              >
                {t('group_rename', 'Rename group')}
              </button>
            )}
          </div>
          <InviteButton update={update} />
          <button
            type="button"
            onClick={connect}
            className="h-[44px] mobile:flex-1 px-[16px] rounded-[10px] bg-btnPrimary text-white font-[600] hover:brightness-110 transition-[filter]"
          >
            {t('pages_connect', 'Connect Pages')}
          </button>
        </div>

        {!!group && !!alone && (
          <div className="flex flex-wrap items-center gap-x-[16px] px-[16px] py-[6px] rounded-[10px] bg-btnSimple">
            <span className="flex-1 min-w-[180px] py-[6px]">
              {alone === 1
                ? t('page_without_group', '1 Page is in no group yet.')
                : t(
                    'pages_without_group',
                    '{{total}} Pages are in no group yet.',
                    { total: alone }
                  )}
            </span>
            <button
              type="button"
              onClick={() => setGroup('')}
              className="h-[36px] mobile:h-[44px] font-[600] text-textItemFocused hover:underline"
            >
              {t('pages_show_all', 'Show all Pages')}
            </button>
          </div>
        )}

        <div>
          <div
            className={clsx(
              columns,
              'min-h-[48px] border-b border-newTableBorder text-[13px] text-textItemBlur'
            )}
          >
            <Box
              checked={!!pages.length && chosen.length === pages.length}
              some={!!chosen.length}
              label={t('select_all', 'Select all')}
              onChange={() =>
                setSelected(
                  chosen.length === pages.length ? [] : pages.map((p) => p.id)
                )
              }
            />
            {chosen.length ? (
              <div className="col-[2/-1] flex items-center gap-[12px] text-[14px] text-newTextColor">
                <span className="tabular-nums">
                  {t('pages_selected', '{{total}} selected', {
                    total: chosen.length,
                  })}
                </span>
                <button
                  type="button"
                  onClick={move(chosen)}
                  className="h-[36px] px-[12px] rounded-[8px] bg-btnSimple text-btnText font-[600] hover:brightness-95"
                >
                  {t('group_move', 'Move to a group')}
                </button>
              </div>
            ) : (
              <>
                <span>
                  <span className="mobile:hidden">{t('page_name', 'Page')}</span>
                  <span className="hidden mobile:inline">
                    {t('select_all', 'Select all')}
                  </span>
                </span>
                <span className="mobile:hidden">{t('group_one', 'Group')}</span>
                <span className="mobile:hidden">
                  {t('posting_times', 'Posting times')}
                </span>
                <span className="mobile:hidden">
                  {t('next_post', 'Next post')}
                </span>
                <span className="mobile:hidden">
                  {t('page_state', 'Connection')}
                </span>
              </>
            )}
          </div>
          <ul>
            {pages.map((page) => (
              <li
                key={page.id}
                className={clsx(
                  columns,
                  'min-h-[64px] py-[8px] border-b border-newTableBorder'
                )}
              >
                <Box
                  checked={selected.includes(page.id)}
                  label={t('page_select', 'Select {{name}}', {
                    name: page.name,
                    interpolation: { escapeValue: false },
                  })}
                  onChange={toggle(page.id)}
                />
                <div className="flex items-center gap-[12px] min-w-0">
                  <ImageWithFallback
                    fallbackSrc="/no-picture.jpg"
                    src={page.picture || '/no-picture.jpg'}
                    alt=""
                    width={40}
                    height={40}
                    className={clsx(
                      'w-[40px] h-[40px] shrink-0 rounded-[10px]',
                      page.disabled && 'opacity-50'
                    )}
                  />
                  <div className="min-w-0">
                    <div className="text-[15px] font-[600] truncate">
                      {page.name}
                    </div>
                    <div className="hidden mobile:block text-[13px] leading-[1.45] text-textItemBlur">
                      {!group && page.customer?.name && (
                        <div className="truncate">{page.customer.name}</div>
                      )}
                      <div className="truncate tabular-nums">
                        {nextPost(page)}
                      </div>
                    </div>
                    {(waits(page) ||
                      page.disabled ||
                      !!suggestedFeatures('calendar', page as any).length) && (
                      <div className="hidden mobile:block mt-[6px] text-[13px]">
                        {state(page)}
                      </div>
                    )}
                  </div>
                </div>
                <div className="min-w-0 mobile:hidden">
                  <button
                    type="button"
                    onClick={move([page])}
                    className={clsx(
                      cellButton,
                      !page.customer?.name && 'text-textItemBlur'
                    )}
                  >
                    {page.customer?.name ||
                      (groups.length
                        ? t('group_choose', 'Choose a group')
                        : t('group_create', 'Add to a group'))}
                  </button>
                </div>
                <div className="min-w-0 mobile:hidden">
                  <button
                    type="button"
                    onClick={editTimes(page)}
                    className={clsx(cellButton, 'tabular-nums')}
                  >
                    {dates.times(page)}
                  </button>
                </div>
                <div
                  className={clsx(
                    'min-w-0 truncate tabular-nums mobile:hidden',
                    !next?.[page.id] && 'text-textItemBlur'
                  )}
                >
                  {nextPost(page)}
                </div>
                <div className="min-w-0 mobile:hidden">{state(page)}</div>
                <Menu
                  canChangeProfilePicture={page.changeProfilePicture}
                  canChangeNickName={page.changeNickName}
                  refreshChannel={reconnect as any}
                  mutate={mutate}
                  onChange={update}
                  id={page.id}
                  canEnable={!!page.disabled && user?.totalChannels! > enabled}
                  canDisable={!page.disabled}
                />
              </li>
            ))}
          </ul>
          {!pages.length && (
            <div className="py-[32px] text-center text-[15px] text-textItemBlur">
              {t('pages_none_found', 'No Page has this name')}
            </div>
          )}
        </div>
      </div>
    </CalendarContext.Provider>
  );
};

// a link for somebody else, who connects a Page without an account here
const InviteButton: FC<{ update: () => void }> = ({ update }) => {
  const t = useT();
  const invite = useAddProvider(update, true);
  return (
    <button
      type="button"
      onClick={invite}
      className="h-[44px] mobile:flex-1 px-[16px] rounded-[10px] bg-btnSimple text-btnText font-[600] hover:brightness-95"
    >
      {t('pages_invite', 'Invite by link')}
    </button>
  );
};
