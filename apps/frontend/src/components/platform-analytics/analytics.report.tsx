'use client';

import { FC, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import dayjs from 'dayjs';
import { orderBy } from 'lodash';
import { useRouter } from 'next/navigation';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useGroup } from '@gitroom/frontend/components/groups/use.group';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { formatMetric } from '@gitroom/frontend/components/platform-analytics/analytics.metric';
import {
  BestPost,
  Overview,
  useBestPosts,
  useOverview,
  useOverviewMetrics,
} from '@gitroom/frontend/components/platform-analytics/use.overview';

const number = (value: number) => formatMetric(value, {}, false);

// Always dark on white: it is a sheet of paper, also on a dark screen
const Sheet: FC<{
  title: string;
  month: string;
  data: Overview;
  posts: BestPost[];
}> = ({ title, month, data, posts }) => {
  const t = useT();
  const metrics = useOverviewMetrics(data.numbers);
  const name = (id: string) => data.pages.find((p) => p.id === id)?.name;
  const previousMonth = dayjs(`${month}-01`)
    .subtract(1, 'month')
    .format('MMMM');
  const head =
    'py-[8px] print:py-[6px] ps-[16px] first:ps-0 font-[600] text-end first:text-start align-bottom';
  const cell =
    'py-[8px] print:py-[6px] ps-[16px] first:ps-0 text-end first:text-start tabular-nums';

  return (
    <article className="bg-white text-[#14181f] text-[14px] print:text-[13px] leading-[1.45] p-[40px] mobile:p-[20px] print:p-0">
      <h1 className="text-[28px] mobile:text-[24px] leading-[1.2] font-[700] tracking-[-0.02em]">
        {title}
      </h1>
      <p className="pt-[4px] text-[16px] text-[#5b6472]">
        {t('report_month', 'Facebook in {{month}}', {
          month: dayjs(`${month}-01`).format('MMMM YYYY'),
        })}
      </p>

      <dl className="mt-[28px] grid grid-cols-4 mobile:grid-cols-2 print:grid-cols-4 gap-[20px] border-y border-[#d9dee6] py-[18px]">
        {metrics.map((metric) => {
          const now = Number(metric.total);
          const before = Number(metric.previous?.total || 0);
          const change = before
            ? Math.round(((now - before) / before) * 100)
            : 0;
          return (
            <div key={metric.id}>
              <dt className="text-[13px] text-[#5b6472]">{metric.label}</dt>
              <dd className="text-[24px] leading-[1.3] font-[700] tabular-nums">
                {number(now)}
              </dd>
              {!!before && (
                <dd className="text-[13px] text-[#5b6472]">
                  {change
                    ? t(
                        change > 0 ? 'report_more' : 'report_less',
                        change > 0
                          ? '{{change}}% more than in {{month}}'
                          : '{{change}}% less than in {{month}}',
                        { change: Math.abs(change), month: previousMonth }
                      )
                    : t('report_same', 'Same as in {{month}}', {
                        month: previousMonth,
                      })}
                </dd>
              )}
            </div>
          );
        })}
      </dl>

      {data.numbers!.pages.length > 1 && (
        <section className="mt-[28px]">
          <h2 className="text-[17px] font-[700]">{t('pages', 'Pages')}</h2>
          <table className="w-full mt-[6px] border-collapse">
            <thead>
              <tr className="border-b border-[#14181f] text-[13px]">
                <th className={head}>{t('page_name', 'Page')}</th>
                {metrics.map((metric) => (
                  <th
                    key={metric.id}
                    className={
                      head +
                      (metric.id === 'views'
                        ? ''
                        : ' mobile:hidden print:table-cell')
                    }
                  >
                    {metric.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orderBy(data.numbers!.pages, ['views'], ['desc']).map((page) => (
                <tr
                  key={page.id}
                  className="border-b border-[#d9dee6] break-inside-avoid"
                >
                  <td className={cell}>{name(page.id)}</td>
                  {metrics.map((metric) => (
                    <td
                      key={metric.id}
                      className={
                        cell +
                        (metric.id === 'views'
                          ? ''
                          : ' mobile:hidden print:table-cell')
                      }
                    >
                      {number(page[metric.id])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {!!posts.length && (
        <section className="mt-[28px]">
          <h2 className="text-[17px] font-[700]">
            {t('report_posts', 'Posts seen the most')}
          </h2>
          <ol>
            {posts.slice(0, 5).map((post) => (
              <li
                key={post.id}
                className="py-[10px] border-b border-[#d9dee6] flex items-baseline gap-[24px] break-inside-avoid"
              >
                <div className="flex-1 min-w-0">
                  <p className="line-clamp-2">
                    {post.content ||
                      t('post_without_text', 'Post without text')}
                  </p>
                  <p className="text-[13px] text-[#5b6472]">
                    {name(post.integrationId)},{' '}
                    {fromUtc(post.publishDate).format('MMM D')}
                  </p>
                </div>
                <p className="shrink-0 tabular-nums text-end">
                  {t('report_views', '{{total}} views', {
                    total: number(post.views || 0),
                  })}
                </p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <p className="mt-[24px] text-[12px] text-[#5b6472]">
        {t(
          'report_note',
          'Numbers from Facebook. Views are added up over the Pages, so one person can be counted more than once.'
        )}
      </p>
    </article>
  );
};

// One group, one finished month, to print or to save as PDF
export const AnalyticsReport = () => {
  const t = useT();
  const router = useRouter();
  const { current } = useGroup();
  // five finished months: the first collection reaches back about six
  const months = Array.from({ length: 5 }, (_, index) =>
    dayjs()
      .startOf('month')
      .subtract(index + 1, 'month')
      .format('YYYY-MM')
  );
  const [month, setMonth] = useState(months[0]);
  const { data, isLoading, error } = useOverview({ month });
  const { data: posts } = useBestPosts({ month }, 'views');
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const title = current?.name || t('all_pages', 'All Pages');
  const complete = !!data?.numbers?.pages.length && !!posts;
  const sheet = complete && (
    <Sheet title={title} month={month} data={data!} posts={posts!} />
  );

  // the name the browser proposes for the PDF
  const print = () => {
    const before = document.title;
    document.title = `${title} ${month}`;
    window.print();
    document.title = before;
  };

  return (
    <div className="bg-newBgColorInner flex-1 min-w-0 p-[20px] mobile:px-[16px] mobile:py-[12px]">
      <div className="max-w-[860px] mx-auto flex flex-col gap-[16px]">
        <div className="flex flex-wrap items-center gap-[12px]">
          <button
            type="button"
            onClick={() => router.push('/analytics')}
            className="h-[44px] px-[12px] -ms-[12px] rounded-[10px] text-[14px] font-[600] text-textItemBlur hover:text-newTextColor hover:bg-btnSimple mobile:basis-full mobile:text-start"
          >
            {t('report_back', 'Back to analytics')}
          </button>
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            aria-label={t('report_choose_month', 'Month')}
            className="ms-auto mobile:ms-0 mobile:flex-1 h-[44px] px-[12px] rounded-[10px] bg-btnSimple text-[14px] font-[600] outline-none"
          >
            {months.map((p) => (
              <option key={p} value={p}>
                {dayjs(`${p}-01`).format('MMMM YYYY')}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={print}
            disabled={!complete || data?.collecting}
            className="h-[44px] px-[16px] rounded-[10px] bg-btnPrimary text-white text-[14px] font-[600] hover:brightness-110 disabled:opacity-50"
          >
            {t('report_print', 'Print or save as PDF')}
          </button>
        </div>
        {data?.collecting && (
          <p
            role="status"
            className="px-[16px] py-[12px] rounded-[10px] bg-btnSimple text-[14px]"
          >
            {t(
              'report_collecting',
              'Numbers are still arriving from Facebook. You can print once they are complete.'
            )}
          </p>
        )}
        {isLoading ? (
          <div className="h-[300px] flex items-center justify-center">
            <LoadingComponent />
          </div>
        ) : sheet ? (
          <div className="rounded-[14px] overflow-hidden border border-newTableBorder">
            {sheet}
          </div>
        ) : (
          !data?.collecting && (
            <p className="p-[24px] rounded-[14px] border border-newTableBorder bg-newTableHeader text-[15px]">
              {error
                ? t(
                    'overview_failed',
                    'The numbers could not be loaded. Open this screen again in a moment.'
                  )
                : t('report_none', 'There are no numbers for this month.')}
            </p>
          )
        )}
      </div>
      {ready &&
        sheet &&
        createPortal(
          <div className="print-sheet hidden print:block">{sheet}</div>,
          document.body
        )}
    </div>
  );
};
