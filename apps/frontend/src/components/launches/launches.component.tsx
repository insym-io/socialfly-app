'use client';

import { AddProviderButton } from '@gitroom/frontend/components/launches/add.provider.component';
import { useMemo } from 'react';
import Link from 'next/link';
import { orderBy } from 'lodash';
import { CalendarWeekProvider } from '@gitroom/frontend/components/launches/calendar.context';
import { Filters } from '@gitroom/frontend/components/launches/filters';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { Calendar } from './calendar';
import { EmptyState } from '@gitroom/frontend/components/ui/empty.state';
import { DNDProvider } from '@gitroom/frontend/components/launches/helpers/dnd.provider';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { useConnectResult } from '@gitroom/frontend/components/launches/helpers/use.connect.result';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { Onboarding } from '@gitroom/frontend/components/onboarding/onboarding';
import { ChannelsAfterPayment } from '@gitroom/frontend/components/layout/check.payment';
import { HubspotInstalled } from '@gitroom/frontend/components/launches/hubspot.installed';
import { ReviewAskBanner } from '@gitroom/frontend/components/launches/review.ask.banner';

export const SVGLine = () => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="5"
      height="52"
      viewBox="0 0 5 52"
      fill="none"
      className="rtl:rotate-180"
    >
      <path
        d="M0.5 4C0.5 1.79086 2.29086 0 4.5 0V52C2.29086 52 0.5 50.2091 0.5 48V4Z"
        fill="url(#paint0_linear_1930_1119)"
      />
      <path
        d="M0.5 4C0.5 1.79086 2.29086 0 4.5 0V52C2.29086 52 0.5 50.2091 0.5 48V4Z"
        fill="url(#paint1_radial_1930_1119)"
      />
      <defs>
        <linearGradient
          id="paint0_linear_1930_1119"
          x1="-7"
          y1="-27.7727"
          x2="-2.58929"
          y2="-28.6843"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#174ad1" />
          <stop offset="1" stopColor="#174ad1" />
        </linearGradient>
        <radialGradient
          id="paint1_radial_1930_1119"
          cx="0"
          cy="0"
          r="1"
          gradientUnits="userSpaceOnUse"
          gradientTransform="translate(1.19333 7.45342) rotate(21.2064) scale(16.1503 188.627)"
        >
          <stop stopColor="#5c8aff" />
          <stop offset="1" stopColor="#5c8aff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
};

export const LaunchesComponent = () => {
  const t = useT();
  const { group } = useGroup();
  const { isLoading, data: integrations, mutate } = useIntegrationList();
  useConnectResult('/launches');

  const sortedIntegrations = useMemo(() => {
    return orderBy(
      integrations,
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [integrations]);
  const disconnected = sortedIntegrations.filter(
    (p) => p.refreshNeeded && !p.disabled && (!group || p.customer?.id === group)
  );

  if (isLoading) {
    return (
      <div className="bg-newBgColorInner p-[20px] flex flex-1 flex-col gap-[15px] transition-all items-center justify-center">
        <LoadingComponent />
      </div>
    );
  }

  return (
    <DNDProvider>
      <Onboarding />
      <ChannelsAfterPayment integrations={integrations} />
      <HubspotInstalled />
      {!sortedIntegrations.length ? (
        <div className="bg-newBgColorInner flex-1 flex">
          <EmptyState
            title={t('connect_first_channel', 'Connect your first channel')}
            text={t(
              'connect_first_channel_text',
              'Then plan your posts on the calendar, and they go out by themselves.'
            )}
          >
            <AddProviderButton primary={true} update={() => mutate()} />
          </EmptyState>
        </div>
      ) : (
        <CalendarWeekProvider integrations={sortedIntegrations} group={group}>
          <div className="bg-newBgColorInner flex-1 min-w-0 flex-col flex p-[20px] mobile:px-[16px] mobile:pt-[12px] mobile:pb-[84px] gap-[16px] mobile:gap-[12px] mobile:min-h-[440px]">
            <ReviewAskBanner />
            {!!disconnected.length && (
              <div
                role="status"
                className="flex flex-wrap items-center gap-x-[16px] gap-y-[4px] px-[16px] py-[10px] mobile:pb-0 rounded-[10px] bg-btnSimple text-[14px] leading-[1.5]"
              >
                <span className="flex-1 min-w-[220px]">
                  {disconnected.length === 1
                    ? t(
                        'page_disconnected',
                        '{{name}} is disconnected. Its posts cannot go out.',
                        {
                          name: disconnected[0].name,
                          interpolation: { escapeValue: false },
                        }
                      )
                    : t(
                        'pages_disconnected',
                        '{{total}} Pages are disconnected. Their posts cannot go out.',
                        { total: disconnected.length }
                      )}
                </span>
                <Link
                  href="/pages"
                  className="h-[36px] mobile:h-[44px] flex items-center font-[600] text-textItemFocused hover:underline"
                >
                  {t('connect_again', 'Connect again')}
                </Link>
              </div>
            )}
            <Filters />
            <div className="flex-1 flex">
              <Calendar />
            </div>
          </div>
        </CalendarWeekProvider>
      )}
    </DNDProvider>
  );
};
