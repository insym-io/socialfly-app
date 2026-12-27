import { useCallback } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { AnalyticsMetric } from '@gitroom/frontend/components/platform-analytics/analytics.metric';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export interface Totals {
  views: number;
  engagement: number;
  follows: number;
  posts: number;
}

export interface PageTotals extends Totals {
  id: string;
  previous: Totals | null;
}

export interface Overview {
  // some Pages are being asked for their numbers right now
  collecting: boolean;
  updated?: string;
  pages: Array<{ id: string; name: string; picture?: string }>;
  numbers: null | {
    from: string;
    to: string;
    totals: Totals;
    previous: Totals | null;
    series: Array<{ date: string } & Omit<Totals, 'posts'>>;
    pages: PageTotals[];
  };
}

export interface BestPost {
  id: string;
  group: string;
  integrationId: string;
  content: string;
  image: string;
  publishDate: string;
  releaseURL?: string;
  views: number | null;
  reactions: number | null;
  comments: number | null;
  clicks: number | null;
}

export type Period = { date: number } | { month: string };

// The stored numbers of the chosen group
const useStored = <T>(
  path: string,
  query: Record<string, string>,
  refreshInterval?: (data?: T) => number
) => {
  const fetch = useFetch();
  const { group } = useGroup();
  const load = useCallback(async (url: string): Promise<T> => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('numbers');
    }
    return response.json();
  }, []);
  const search = new URLSearchParams({
    ...query,
    ...(group ? { customer: group } : {}),
  });
  return useSWR<T>(`${path}?${search}`, load, {
    revalidateOnFocus: false,
    ...(refreshInterval ? { refreshInterval } : {}),
  });
};

const asQuery = (period: Period): Record<string, string> =>
  'month' in period
    ? { month: period.month }
    : { date: String(period.date) };

export const useOverview = (period: Period) =>
  useStored<Overview>('/analytics/overview', asQuery(period), (data) =>
    data?.collecting ? 5000 : 0
  );

// while numbers arrive the lists are asked for again
export const useBestPosts = (
  period: Period,
  sort: string,
  collecting?: boolean
) =>
  useStored<BestPost[]>(
    '/analytics/overview/posts',
    { ...asQuery(period), sort },
    () => (collecting ? 10000 : 0)
  );

export const usePostTimes = (collecting?: boolean) =>
  useStored<Array<{ date: string; views: number; integrationId: string }>>(
    '/analytics/overview/times',
    {},
    () => (collecting ? 10000 : 0)
  );

// The four numbers, in the shape the tiles and the chart take
export const useOverviewMetrics = (numbers: Overview['numbers']) => {
  const t = useT();
  if (!numbers) {
    return [];
  }
  const { totals, previous, series, from, to } = numbers;
  const metric = (
    id: keyof Totals,
    label: string
  ): AnalyticsMetric & { id: keyof Totals } => ({
    id,
    label,
    data:
      id === 'posts'
        ? []
        : series.map((day) => ({ date: day.date, total: day[id] })),
    total: String(totals[id]),
    ...(previous ? { previous: { total: String(previous[id]), from, to } } : {}),
  });
  return [
    metric('views', t('number_views', 'Views')),
    metric('engagement', t('number_engagement', 'Engagement')),
    metric('follows', t('number_follows', 'New followers')),
    metric('posts', t('number_posts', 'Posts published')),
  ];
};
