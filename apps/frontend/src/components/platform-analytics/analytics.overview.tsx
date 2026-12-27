'use client';

import { FC, ReactNode, useMemo, useState } from 'react';
import clsx from 'clsx';
import dayjs from 'dayjs';
import { orderBy } from 'lodash';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import { useMediaDirectory } from '@gitroom/react/helpers/use.media.directory';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { usePostActions } from '@gitroom/frontend/components/launches/calendar';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import {
  formatMetric,
  MetricTile,
} from '@gitroom/frontend/components/platform-analytics/analytics.metric';
import { AnalyticsChart } from '@gitroom/frontend/components/platform-analytics/analytics.chart';
import { BestTimes } from '@gitroom/frontend/components/platform-analytics/analytics.times';
import {
  BestPost,
  Totals,
  useBestPosts,
  useOverview,
  useOverviewMetrics,
} from '@gitroom/frontend/components/platform-analytics/use.overview';

const short = (value: number) => formatMetric(value, {});
const full = (value: number) => formatMetric(value, {}, false);
const panel =
  'bg-newTableHeader border border-newTableBorder rounded-[14px] min-w-0';

// How much more or less than in the period before
export const Change: FC<{ now: number; before?: number }> = ({
  now,
  before,
}) => {
  if (!before) {
    return null;
  }
  const change = Math.round(((now - before) / before) * 100);
  if (!change) {
    return <span className="text-textItemBlur">0%</span>;
  }
  return (
    <span
      className={clsx('whitespace-nowrap', change > 0 ? 'text-ok' : 'text-bad')}
    >
      {change > 0 ? '▲' : '▼'}{' '}
      {Math.abs(change) > 999 ? '>999' : Math.abs(change)}%
    </span>
  );
};

const SortHead: FC<{
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}> = ({ active, onClick, children }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={clsx(
      'h-[44px] text-end truncate hover:text-newTextColor transition-colors',
      active && 'text-newTextColor font-[600]'
    )}
  >
    {children}
    {active ? ' ↓' : ''}
  </button>
);

const pageColumns =
  'grid items-center gap-x-[16px] grid-cols-[minmax(150px,2fr)_repeat(4,minmax(84px,1fr))] mobile:grid-cols-[minmax(0,1fr)_auto_auto] mobile:gap-x-[12px]';

const PagesTable: FC<{
  pages: Integrations[];
  numbers: NonNullable<
    NonNullable<ReturnType<typeof useOverview>['data']>['numbers']
  >;
  onOpen: (id: string) => void;
}> = ({ pages, numbers, onOpen }) => {
  const t = useT();
  const [sort, setSort] = useState<keyof Totals>('views');
  const heads: Array<[keyof Totals, string]> = [
    ['views', t('number_views', 'Views')],
    ['engagement', t('number_engagement', 'Engagement')],
    ['follows', t('number_follows', 'New followers')],
    ['posts', t('number_posts_short', 'Posts')],
  ];
  const rows = useMemo(
    () =>
      orderBy(
        pages.map((page) => ({
          page,
          totals: numbers.pages.find((p) => p.id === page.id),
        })),
        [(p) => p.totals?.[sort] ?? -1, (p) => p.page.name.toLowerCase()],
        ['desc', 'asc']
      ),
    [pages, numbers, sort]
  );
  // phones show the number the list is sorted by, chosen here
  const onPhone = (id: keyof Totals) => id !== sort && 'mobile:hidden';

  return (
    <section className={clsx(panel, 'px-[16px]')}>
      <div className="flex items-center justify-between gap-[12px] pt-[14px]">
        <h2 className="text-[15px] font-[600]">{t('pages', 'Pages')}</h2>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as keyof Totals)}
          aria-label={t('sort_by', 'Sort by')}
          className="hidden mobile:block h-[44px] px-[10px] rounded-[10px] bg-btnSimple text-[14px] font-[600] outline-none"
        >
          {heads.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div
        className={clsx(
          pageColumns,
          'text-[13px] text-textItemBlur border-b border-newTableBorder mobile:hidden'
        )}
      >
        <span>{t('page_name', 'Page')}</span>
        {heads.map(([id, label]) => (
          <SortHead key={id} active={sort === id} onClick={() => setSort(id)}>
            {label}
          </SortHead>
        ))}
      </div>
      <ul>
        {rows.map(({ page, totals }) => (
          <li
            key={page.id}
            className="border-b border-newTableBorder last:border-0"
          >
            <button
              type="button"
              onClick={() => onOpen(page.id)}
              className={clsx(
                pageColumns,
                'w-full min-h-[60px] py-[8px] text-start text-[14px] tabular-nums group/row'
              )}
            >
              <span className="flex items-center gap-[12px] min-w-0">
                <ImageWithFallback
                  fallbackSrc="/no-picture.jpg"
                  src={page.picture || '/no-picture.jpg'}
                  alt=""
                  width={36}
                  height={36}
                  className={clsx(
                    'w-[36px] h-[36px] shrink-0 rounded-[10px]',
                    page.disabled && 'opacity-50'
                  )}
                />
                <span className="font-[600] truncate group-hover/row:underline underline-offset-4">
                  {page.name}
                </span>
              </span>
              {heads.map(([id]) => (
                <span
                  key={id}
                  title={totals ? full(totals[id]) : undefined}
                  className={clsx(
                    'flex items-center justify-end gap-[8px]',
                    onPhone(id)
                  )}
                >
                  {totals ? (
                    <>
                      {sort === id && (
                        <span className="text-[12px]">
                          <Change
                            now={totals[id]}
                            before={totals.previous?.[id]}
                          />
                        </span>
                      )}
                      {short(totals[id])}
                    </>
                  ) : (
                    <span className="text-textItemBlur">-</span>
                  )}
                </span>
              ))}
              <svg
                width="8"
                height="14"
                viewBox="0 0 7 13"
                fill="none"
                aria-hidden="true"
                className="hidden mobile:block rtl:rotate-180 text-textItemBlur"
              >
                <path
                  d="M1 1.5L6 6.5L1 11.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

const postColumns =
  'grid items-center gap-x-[16px] grid-cols-[minmax(200px,1fr)_repeat(4,76px)_92px] mobile:grid-cols-[minmax(0,1fr)_auto]';
const isVideo = (path: string) => /\.(mp4|mov|webm)(\?|$)/i.test(path);

const BestPosts: FC<{
  days: number;
  pages: Integrations[];
  collecting: boolean;
}> = ({ days, pages, collecting }) => {
  const t = useT();
  const mediaDirectory = useMediaDirectory();
  const { editPost } = usePostActions();
  const [sort, setSort] = useState('views');
  const { data, isLoading, error } = useBestPosts(
    { date: days },
    sort,
    collecting
  );
  const heads = [
    ['views', t('number_views', 'Views')],
    ['reactions', t('number_reactions', 'Reactions')],
    ['comments', t('number_comments', 'Comments')],
    ['clicks', t('number_clicks', 'Clicks')],
  ] as Array<['views' | 'reactions' | 'comments' | 'clicks', string]>;

  const again = (post: BestPost, className: string) => (
    <button
      type="button"
      onClick={editPost({ group: post.group }, true)}
      className={clsx(
        'h-[36px] mobile:h-[44px] px-[12px] rounded-[8px] bg-btnSimple text-btnText text-[13px] font-[600] whitespace-nowrap hover:brightness-95',
        className
      )}
    >
      {t('post_use_again', 'Use again')}
    </button>
  );

  return (
    <section className={clsx(panel, 'px-[16px]')}>
      <div className="flex items-center justify-between gap-[12px] pt-[14px]">
        <h2 className="text-[15px] font-[600]">
          {t('best_posts', 'Best posts')}
        </h2>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label={t('sort_by', 'Sort by')}
          className="hidden mobile:block h-[44px] px-[10px] rounded-[10px] bg-btnSimple text-[14px] font-[600] outline-none"
        >
          {heads.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {isLoading ? (
        <div className="py-[16px] flex flex-col gap-[12px]">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="h-[48px] rounded-[8px] bg-newBgLineColor animate-pulse"
            />
          ))}
        </div>
      ) : !data?.length ? (
        <p className="py-[24px] text-[14px] text-textItemBlur">
          {error
            ? t(
                'best_posts_failed',
                'The posts could not be loaded. Open this screen again in a moment.'
              )
            : t(
                'best_posts_none',
                'No post of this period has numbers yet. They arrive within a day of publishing.'
              )}
        </p>
      ) : (
        <>
          <div
            className={clsx(
              postColumns,
              'text-[13px] text-textItemBlur border-b border-newTableBorder mobile:hidden'
            )}
          >
            <span>{t('post', 'Post')}</span>
            {heads.map(([id, label]) => (
              <SortHead
                key={id}
                active={sort === id}
                onClick={() => setSort(id)}
              >
                {label}
              </SortHead>
            ))}
            <span />
          </div>
          <ul>
            {data.map((post) => (
              <li
                key={post.id}
                className={clsx(
                  postColumns,
                  'min-h-[68px] py-[10px] border-b border-newTableBorder last:border-0 text-[14px] tabular-nums'
                )}
              >
                <a
                  href={post.releaseURL || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-[12px] min-w-0 group/post"
                >
                  <span className="w-[44px] h-[44px] shrink-0 rounded-[8px] overflow-hidden bg-newBgLineColor flex items-center justify-center">
                    {post.image && !isVideo(post.image) ? (
                      <img
                        src={mediaDirectory.set(post.image)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="text-textItemBlur"
                      >
                        <path
                          d={
                            post.image
                              ? 'M8 5v14l11-7z'
                              : 'M4 6h16M4 12h16M4 18h10'
                          }
                        />
                      </svg>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate mobile:whitespace-normal mobile:line-clamp-2 group-hover/post:underline underline-offset-4">
                      {post.content ||
                        t('post_without_text', 'Post without text')}
                    </span>
                    <span className="block truncate text-[13px] text-textItemBlur">
                      {pages.find((p) => p.id === post.integrationId)?.name}
                      {', '}
                      {fromUtc(post.publishDate).format('MMM D')}
                    </span>
                    <span className="hidden mobile:block text-[13px] font-[600]">
                      {heads.find(([id]) => id === sort)?.[1]}:{' '}
                      {short(post[sort as 'views'] || 0)}
                    </span>
                  </span>
                </a>
                {heads.map(([id]) => (
                  <span
                    key={id}
                    className="text-end mobile:hidden"
                    title={post[id] === null ? undefined : full(post[id] || 0)}
                  >
                    {post[id] === null ? (
                      <span className="text-textItemBlur">-</span>
                    ) : (
                      short(post[id] || 0)
                    )}
                  </span>
                ))}
                {again(post, 'justify-self-end')}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};

// All Pages of the group together, from the stored numbers
export const AnalyticsOverview: FC<{
  days: number;
  pages: Integrations[];
  onOpen: (id: string) => void;
}> = ({ days, pages, onOpen }) => {
  const t = useT();
  const { data, isLoading, error } = useOverview({ date: days });
  const metrics = useOverviewMetrics(data?.numbers || null);
  const [selected, setSelected] = useState<keyof Totals>('views');
  const shown = metrics.find((p) => p.id === selected);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-[16px]">
        <div className="h-[104px] rounded-[14px] bg-newTableHeader animate-pulse" />
        <div className="h-[372px] rounded-[14px] bg-newTableHeader animate-pulse" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <p className={clsx(panel, 'p-[24px] text-[15px]')}>
        {t(
          'overview_failed',
          'The numbers could not be loaded. Open this screen again in a moment.'
        )}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-[16px] min-w-0">
      {data.collecting && (
        <p
          role="status"
          className="px-[16px] py-[12px] rounded-[10px] bg-btnSimple text-[14px]"
        >
          {data.numbers
            ? t(
                'overview_collecting_more',
                'New numbers are arriving from Facebook. The totals below still change.'
              )
            : t(
                'overview_collecting',
                'Getting the numbers of the last six months from Facebook. This takes a minute or two the first time.'
              )}
        </p>
      )}

      {!data.numbers && !data.collecting && (
        <p className={clsx(panel, 'p-[24px] text-[15px]')}>
          {t(
            'overview_none',
            'Facebook has no numbers for these Pages yet. It starts counting once a Page has enough followers. Open a Page below to see what there is.'
          )}
        </p>
      )}

      {data.numbers && (
        <>
          <div className="grid grid-cols-4 mobile:grid-cols-2 gap-[1px] rounded-[14px] overflow-hidden border border-newTableBorder bg-newTableBorder">
            {metrics.map((metric) => (
              <MetricTile
                key={metric.id}
                metric={metric}
                selected={selected === metric.id}
                onClick={
                  metric.data.length > 1
                    ? () => setSelected(metric.id)
                    : undefined
                }
              />
            ))}
          </div>
          {!!shown?.data.length && (
            <div className={clsx(panel, 'p-[16px]')}>
              <AnalyticsChart
                metric={shown}
                className="h-[260px] mobile:h-[200px]"
              />
            </div>
          )}
        </>
      )}

      <PagesTable
        pages={pages}
        numbers={
          data.numbers || {
            from: '',
            to: '',
            totals: { views: 0, engagement: 0, follows: 0, posts: 0 },
            previous: null,
            series: [],
            pages: [],
          }
        }
        onOpen={onOpen}
      />
      <BestPosts days={days} pages={pages} collecting={data.collecting} />
      <BestTimes collecting={data.collecting} />
      {data.updated && (
        <p className="text-[13px] text-textItemBlur">
          {t(
            'overview_updated',
            'Collected once a day, last on {{date}}. Views are added up over the Pages; one person can be counted more than once.',
            { date: dayjs(data.updated).format('MMM D, HH:mm') }
          )}
        </p>
      )}
    </div>
  );
};
