'use client';

import useSWR from 'swr';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { orderBy, uniqBy } from 'lodash';
import clsx from 'clsx';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import {
  isBrandMark,
  PlatformIcon,
} from '@gitroom/frontend/components/ui/platform.icon.component';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { RenderAnalytics } from '@gitroom/frontend/components/platform-analytics/render.analytics';
import dayjs from 'dayjs';
import { Button } from '@gitroom/react/form/button';
import { EmptyState } from '@gitroom/frontend/components/ui/empty.state';
import { useAddProvider } from '@gitroom/frontend/components/launches/add.provider.component';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import useCookie from 'react-use-cookie';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';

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

export const PlatformAnalytics = () => {
  const t = useT();
  const addChannel = useAddProvider();

  const [current, setCurrent] = useState(0);
  const [key, setKey] = useState(7);
  const [refresh, setRefresh] = useState(false);
  const [collapseMenu, setCollapseMenu] = useCookie('collapseMenu', '0');
  const toaster = useToaster();
  const reconnectSuggested = useReconnectSuggested('analytics');
  const { group } = useGroup();
  const { data: channels, isLoading } = useIntegrationList();
  const data = useMemo(
    () =>
      (channels || []).filter(
        (f: any) => f.analyticsDays?.length && (!group || f.customer?.id === group)
      ),
    [channels, group]
  );
  useEffect(() => {
    setCurrent(0);
  }, [group]);
  const sortedIntegrations = useMemo(() => {
    return orderBy(
      data,
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [data]);
  const { data: analyticsProviders } = useAnalyticsProviders(
    !isLoading && !sortedIntegrations.length
  );
  const currentIntegration = useMemo(() => {
    return sortedIntegrations[current] || sortedIntegrations[0];
  }, [current, sortedIntegrations]);
  const options = useMemo(() => {
    if (!currentIntegration) {
      return [];
    }
    // The ranges come from the provider (analyticsDays)
    const days: Record<number, string> = {
      7: t('7_days', '7 Days'),
      30: t('30_days', '30 Days'),
      90: t('90_days', '90 Days'),
    };
    return (currentIntegration.analyticsDays as number[])
      .filter((p) => days[p])
      .map((p) => ({
        key: p,
        value: days[p],
      }));
  }, [currentIntegration]);
  const keys = useMemo(() => {
    if (!currentIntegration) {
      return 7;
    }
    if (options.find((p) => p.key === key)) {
      return key;
    }
    return options[0]?.key;
  }, [key, currentIntegration]);

  if (isLoading) {
    return (
      <div className="bg-newBgColorInner p-[20px] flex flex-1 flex-col gap-[15px] transition-all items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  if (!sortedIntegrations.length && !isLoading) {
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
    <>
      <div
        className={clsx(
          'bg-newBgColorInner p-[16px] mobile:px-[16px] mobile:py-[10px] flex flex-col gap-[15px] shrink-0 mobile:w-full',
          collapseMenu === '1' ? 'group sidebar w-[84px]' : 'w-[248px]'
        )}
      >
        <div className="flex gap-[12px] flex-col">
          <div className="flex items-center mobile:hidden">
            <h2 className="group-[.sidebar]:hidden flex-1 text-[15px] font-[700]">
              {t('channels')}
            </h2>
            <div
              onClick={() => setCollapseMenu(collapseMenu === '1' ? '0' : '1')}
              className="group-[.sidebar]:rotate-[180deg] group-[.sidebar]:mx-auto text-textItemBlur hover:text-newTextColor hover:bg-btnSimple rounded-[8px] w-[28px] h-[28px] flex items-center justify-center cursor-pointer select-none"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="7"
                height="13"
                viewBox="0 0 7 13"
                fill="none"
              >
                <path
                  d="M6 11.5L1 6.5L6 1.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
          <div className="flex gap-[2px] mobile:gap-[6px] flex-col mobile:flex-row mobile:overflow-x-auto mobile:scrollbar-none -mx-[6px] mobile:-mx-[16px] mobile:px-[16px] group-[.sidebar]:mx-0 scrollbar scrollbar-thumb-fifth scrollbar-track-newBgColor">
            {sortedIntegrations.map((integration, index) => (
              <div
                key={integration.id}
                onClick={() => {
                  if (integration.refreshNeeded) {
                    toaster.show(
                      t(
                        'reconnect_on_pages',
                        'Connect this Page again on the Pages screen first'
                      ),
                      'warning'
                    );
                    return;
                  }
                  setRefresh(true);
                  setTimeout(() => {
                    setRefresh(false);
                  }, 10);
                  setCurrent(index);
                }}
                className={clsx(
                  'flex gap-[12px] items-center p-[6px] rounded-[10px] text-[14px] font-[500] group/profile mobile:shrink-0 cursor-pointer transition-colors',
                  currentIntegration.id === integration.id
                    ? 'bg-boxFocused text-textItemFocused'
                    : 'hover:bg-boxHover'
                )}
              >
                <div
                  className={clsx(
                    'relative rounded-full flex justify-center items-center gap-[6px]',
                    isBrandMark(integration.identifier)
                      ? 'isolate'
                      : integration.disabled && 'opacity-50'
                  )}
                >
                  {(integration.inBetweenSteps ||
                    integration.refreshNeeded) && (
                    <div className="absolute start-0 top-0 w-[39px] h-[46px] cursor-pointer">
                      <div className="bg-red-500 w-[15px] h-[15px] rounded-full -start-[7px] top-[5px] absolute z-[200] text-[10px] flex justify-center items-center">
                        !
                      </div>
                      <div className="bg-primary/60 w-[39px] h-[46px] start-0 top-0 absolute rounded-full z-[199]" />
                    </div>
                  )}
                  {!!suggestedFeatures('analytics', integration).length && (
                    <div
                      className="bg-amber-600 text-white font-bold w-[15px] h-[15px] rounded-full -start-[7px] top-[5px] absolute z-[200] text-[10px] flex justify-center items-center cursor-pointer"
                      data-tooltip-id="tooltip"
                      data-tooltip-content={t(
                        'reconnect_suggested',
                        'Reconnect suggested, click to see why.'
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        reconnectSuggested(integration)();
                      }}
                    >
                      ↻
                    </div>
                  )}
                  <ImageWithFallback
                    fallbackSrc={`/icons/platforms/${integration.identifier}.png`}
                    src={integration.picture}
                    className={clsx(
                      'rounded-[8px]',
                      isBrandMark(integration.identifier) &&
                        integration.disabled &&
                        'opacity-50'
                    )}
                    alt={integration.identifier}
                    width={36}
                    height={36}
                  />
                  {/* a brand mark stays above the reconnect overlay (z-[199]),
                      the wrapper is isolated so it stays under the tooltips
                      and it hangs a little off the corner to hide less of the
                      picture */}
                  <PlatformIcon
                    identifier={integration.identifier}
                    size={18.41}
                    inactive={integration.disabled}
                    className="absolute bottom-[5px] -end-[5px]"
                    iconClassName="z-10 rounded-[8px] border border-fifth"
                    markClassName="z-[201] -mb-[5px] -me-[3px] bg-newBgColorInner"
                  />
                </div>
                <div
                  className={clsx(
                    'flex-1 truncate group-[.sidebar]:hidden mobile:pe-[8px]',
                    integration.disabled && 'opacity-50'
                  )}
                >
                  {integration.name}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="bg-newBgColorInner flex-1 min-w-0 flex-col flex p-[20px] mobile:p-[12px] gap-[12px]">
        {!!options.length && (
          <div className="flex-1 flex flex-col gap-[14px]">
            <div className="flex items-center justify-between gap-[12px] mobile:flex-col mobile:items-stretch">
              <div className="flex flex-col min-w-0">
                <div className="text-[20px] font-[700] tracking-[-0.01em] truncate">
                  {currentIntegration?.name}
                </div>
                <div className="text-[13px] text-textItemBlur">
                  {dayjs().subtract(keys, 'day').format('MMM D')} -{' '}
                  {dayjs().format('MMM D, YYYY')}
                </div>
              </div>
              <div className="flex p-[3px] gap-[2px] rounded-[11px] bg-btnSimple text-[14px] font-[600]">
                {options.map((option) => (
                  <button
                    type="button"
                    aria-pressed={keys === option.key}
                    key={option.key}
                    onClick={() => setKey(option.key)}
                    className={clsx(
                      'h-[36px] px-[14px] whitespace-nowrap rounded-[8px] transition-colors mobile:flex-1 mobile:px-0',
                      keys === option.key
                        ? 'text-textItemFocused bg-newBgColorInner shadow-sm'
                        : 'text-textItemBlur hover:text-newTextColor'
                    )}
                  >
                    {option.value}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1">
              {!!keys && !!currentIntegration && !refresh && (
                <RenderAnalytics
                  key={currentIntegration.id}
                  integration={currentIntegration} date={keys} />
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
