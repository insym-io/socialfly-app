'use client';

import useSWR from 'swr';
import { useCallback, useContext, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { uniqBy } from 'lodash';
import clsx from 'clsx';
import dayjs from 'dayjs';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/react/form/button';
import { EmptyState } from '@gitroom/frontend/components/ui/empty.state';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { CalendarContext } from '@gitroom/frontend/components/launches/calendar.context';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';
import { RenderAnalytics } from '@gitroom/frontend/components/platform-analytics/render.analytics';
import { useOverview } from '@gitroom/frontend/components/platform-analytics/use.overview';
import { AnalyticsOverview } from '@gitroom/frontend/components/platform-analytics/analytics.overview';

// Every provider with channel analytics, for the empty state
const useAnalyticsProviders = (enabled: boolean) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await (await fetch('/integrations')).json()).social.filter(
      (p: any) => p.analyticsDays?.length
    );
  }, []);
  return useSWR(enabled ? 'analytics-providers' : null, load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    fallbackData: [],
  });
};

// All Pages of the group first, then one Page (?page=), so the browser's back
// button returns to the overview
export const PlatformAnalytics = () => {
  const t = useT();
  const router = useRouter();
  const pageId = useSearchParams().get('page');
  const addChannel = useAddProvider();
  const calendar = useContext(CalendarContext);
  const [days, setDays] = useState(30);
  const reconnectSuggested = useReconnectSuggested('analytics');
  const { group, current } = useGroup();
  const { data: channels, isLoading } = useIntegrationList();
  const data = useMemo(
    () =>
      (channels || []).filter(
        (f: any) =>
          f.analyticsDays?.length && (!group || f.customer?.id === group)
      ),
    [channels, group]
  );
  const { data: analyticsProviders } = useAnalyticsProviders(
    !isLoading && !data.length
  );
  const page = data.find((p: any) => p.id === pageId);
  const options = [
    { key: 7, value: t('7_days', '7 Days') },
    { key: 30, value: t('30_days', '30 Days') },
    { key: 90, value: t('90_days', '90 Days') },
  ].filter((p) => !page || page.analyticsDays.includes(p.key));
  // a platform can offer fewer periods than the one chosen
  const shown = options.some((p) => p.key === days)
    ? days
    : options[0]?.key || 7;

  // the overview says which days its numbers are from
  const { data: overview } = useOverview({ date: shown });
  const stored = !page && overview?.numbers;
  const from = stored ? stored.from : dayjs().subtract(shown, 'day');
  const to = stored ? stored.to : dayjs();

  if (isLoading) {
    return (
      <div className="bg-newBgColorInner flex-1 flex items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="bg-newBgColorInner flex-1 flex">
        <EmptyState
          title={t('no_analytics_yet', 'No statistics yet')}
          text={
            <>
              {t(
                'no_analytics_yet_text',
                'Connect a channel to see how many people your posts reach and how they react.'
              )}
              {analyticsProviders.length > 1 && (
                <div className="mt-[8px] text-[14px]">
                  {t('supported', 'Supported:')}{' '}
                  {uniqBy(
                    analyticsProviders.map((p: any) => p.name),
                    (p: string) => p.toLowerCase()
                  ).join(', ')}
                </div>
              )}
            </>
          }
        >
          <Button
            className="w-full !h-[48px] rounded-[10px]"
            onClick={addChannel}
          >
            {t('add_channel', 'Add Channel')}
          </Button>
        </EmptyState>
      </div>
    );
  }
  return (
    <CalendarContext.Provider
      value={{
        ...calendar,
        integrations: channels || [],
        allIntegrations: channels || [],
      }}
    >
      <div className="bg-newBgColorInner flex-1 min-w-0 flex flex-col gap-[16px] p-[20px] mobile:px-[16px] mobile:py-[12px]">
        {page && (
          <button
            type="button"
            onClick={() => router.push('/analytics')}
            className="self-start h-[36px] mobile:h-[44px] -ms-[10px] px-[10px] rounded-[8px] flex items-center gap-[8px] text-[14px] font-[600] text-textItemBlur hover:text-newTextColor hover:bg-btnSimple transition-colors"
          >
            <svg
              width="7"
              height="13"
              viewBox="0 0 7 13"
              fill="none"
              aria-hidden="true"
              className="rtl:rotate-180"
            >
              <path
                d="M6 11.5L1 6.5L6 1.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {current?.name || t('all_pages', 'All Pages')}
          </button>
        )}
        <div className="flex flex-wrap items-center gap-[12px]">
          <div className="flex-1 flex items-center gap-[12px] min-w-0 mobile:basis-full">
            {page && (
              <ImageWithFallback
                fallbackSrc="/no-picture.jpg"
                src={page.picture || '/no-picture.jpg'}
                alt=""
                width={44}
                height={44}
                className="w-[44px] h-[44px] shrink-0 rounded-[12px]"
              />
            )}
            <div className="min-w-0">
              <h2 className="text-[20px] mobile:text-[17px] font-[700] tracking-[-0.01em] truncate">
                {page?.name || current?.name || t('all_pages', 'All Pages')}
              </h2>
              <div className="text-[13px] text-textItemBlur">
                {dayjs(from).format('MMM D')} -{' '}
                {dayjs(to).format('MMM D, YYYY')}
              </div>
            </div>
          </div>
          {!page && (
            <button
              type="button"
              onClick={() => router.push('/analytics/report')}
              className="h-[42px] mobile:h-[44px] px-[16px] rounded-[10px] bg-btnSimple text-btnText text-[14px] font-[600] whitespace-nowrap hover:brightness-95"
            >
              {t('report_open', 'Monthly report')}
            </button>
          )}
          <div className="flex p-[3px] gap-[2px] rounded-[11px] bg-btnSimple text-[14px] font-[600] mobile:flex-1">
            {options.map((option) => (
              <button
                type="button"
                aria-pressed={shown === option.key}
                key={option.key}
                onClick={() => setDays(option.key)}
                className={clsx(
                  'h-[36px] mobile:h-[38px] px-[14px] whitespace-nowrap rounded-[8px] transition-colors mobile:flex-1 mobile:px-[4px]',
                  shown === option.key
                    ? 'text-textItemFocused bg-newBgColorInner shadow-sm'
                    : 'text-textItemBlur hover:text-newTextColor'
                )}
              >
                {option.value}
              </button>
            ))}
          </div>
        </div>
        {page && !!suggestedFeatures('analytics', page).length && (
          <div className="flex flex-wrap items-center gap-x-[16px] px-[16px] py-[6px] rounded-[10px] bg-btnSimple text-[14px]">
            <span className="flex-1 min-w-[180px] py-[6px]">
              {t(
                'page_numbers_missing',
                'Some numbers of this Page need a permission it does not have yet.'
              )}
            </span>
            <button
              type="button"
              onClick={reconnectSuggested(page)}
              className="h-[36px] mobile:h-[44px] font-[600] text-textItemFocused hover:underline"
            >
              {t('page_renew', 'Renew connection')}
            </button>
          </div>
        )}
        {page ? (
          <RenderAnalytics key={page.id} integration={page} date={shown} />
        ) : (
          <AnalyticsOverview
            days={shown}
            pages={data}
            onOpen={(id) => router.push(`/analytics?page=${id}`)}
          />
        )}
      </div>
    </CalendarContext.Provider>
  );
};
