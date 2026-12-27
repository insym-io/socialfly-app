'use client';

import { FC, useMemo } from 'react';
import clsx from 'clsx';
import dayjs from 'dayjs';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { usePostTimes } from '@gitroom/frontend/components/platform-analytics/use.overview';

const HOURS = 3; // one column
const NEEDED = 20; // posts before anything is said
const PER_CELL = 3; // posts before a cell counts as an answer

export interface TimeCell {
  day: number; // 0 is Monday
  slot: number;
  posts: number;
  score: number; // 1 is a usual post of its Page
}

// Every post is measured against the average of its own Page, so one large
// Page does not decide the hours of all the others
export const bestTimes = (
  posts: Array<{ day: number; hour: number; views: number; page: string }>
): TimeCell[] => {
  const pages = new Map<string, { views: number; posts: number }>();
  for (const { page, views } of posts) {
    const all = pages.get(page) || { views: 0, posts: 0 };
    pages.set(page, { views: all.views + views, posts: all.posts + 1 });
  }
  const cells = new Map<string, TimeCell>();
  for (const { day, hour, views, page } of posts) {
    const own = pages.get(page)!;
    if (!own.views || own.posts < 2) {
      continue;
    }
    const slot = Math.floor(hour / HOURS);
    const cell = cells.get(`${day}-${slot}`) || {
      day,
      slot,
      posts: 0,
      score: 0,
    };
    cell.score += views / (own.views / own.posts);
    cell.posts++;
    cells.set(`${day}-${slot}`, cell);
  }
  return [...cells.values()].map((p) => ({ ...p, score: p.score / p.posts }));
};

const two = (value: number) => String(value % 24).padStart(2, '0');
const range = (slot: number) =>
  `${two(slot * HOURS)}:00-${two((slot + 1) * HOURS)}:00`;

export const BestTimes: FC<{ collecting?: boolean }> = ({ collecting }) => {
  const t = useT();
  const { data } = usePostTimes(collecting);
  const total = data?.length || 0;
  const cells = useMemo(
    () =>
      bestTimes(
        (data || []).map((post) => {
          const date = fromUtc(post.date);
          return {
            day: (date.day() + 6) % 7,
            hour: date.hour(),
            views: post.views,
            page: post.integrationId,
          };
        })
      ),
    [data]
  );
  const best = useMemo(
    () =>
      cells
        .filter((p) => p.posts >= PER_CELL && p.score > 1.1)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    [cells]
  );
  // 5 January 2026 is a Monday
  const day = (index: number, format: string) =>
    dayjs('2026-01-05').add(index, 'day').format(format);

  if (!data) {
    return null;
  }

  return (
    <section className="p-[16px] bg-newTableHeader border border-newTableBorder rounded-[14px] min-w-0">
      <h2 className="text-[15px] font-[600]">
        {t('best_times', 'Best days and hours')}
      </h2>
      {total < NEEDED ? (
        <p className="pt-[8px] text-[14px] text-textItemBlur">
          {t(
            'best_times_wait',
            'This needs {{needed}} published posts with numbers. There are {{total}} so far.',
            { needed: NEEDED, total }
          )}
        </p>
      ) : (
        <>
          <p className="pt-[4px] pb-[16px] text-[14px] text-textItemBlur">
            {best.length
              ? t(
                  'best_times_answer',
                  'Posts did best on {{times}}. Compared with a usual post of the same Page, last six months.',
                  {
                    times: best
                      .map((p) => `${day(p.day, 'dddd')} ${range(p.slot)}`)
                      .join(', '),
                    interpolation: { escapeValue: false },
                  }
                )
              : t(
                  'best_times_even',
                  'No day or hour stands out so far. Try posting at hours you have not used yet.'
                )}
          </p>
          <div className="grid grid-cols-[44px_repeat(8,minmax(0,1fr))] gap-[3px] text-[12px] tabular-nums">
            <span />
            {Array.from({ length: 8 }, (_, slot) => (
              <span key={slot} className="text-textItemBlur text-center">
                {two(slot * HOURS)}
              </span>
            ))}
            {Array.from({ length: 7 }, (_, index) => [
              <span key={`d${index}`} className="self-center text-textItemBlur">
                {day(index, 'ddd')}
              </span>,
              ...Array.from({ length: 8 }, (_, slot) => {
                const cell = cells.find(
                  (p) => p.day === index && p.slot === slot
                );
                const known = cell && cell.posts >= PER_CELL;
                // half as good as usual is empty, twice as good is full
                const strength = known
                  ? Math.min(1, Math.max(0.06, (cell.score - 0.5) / 1.5))
                  : 0;
                const label = cell
                  ? t(
                      'best_times_cell',
                      '{{day}} {{hours}}: {{score}} times a usual post, {{posts}} posts',
                      {
                        day: day(index, 'dddd'),
                        hours: range(slot),
                        score: cell.score.toFixed(1),
                        posts: cell.posts,
                      }
                    )
                  : t('best_times_cell_none', '{{day}} {{hours}}: no posts', {
                      day: day(index, 'dddd'),
                      hours: range(slot),
                    });
                return (
                  <div
                    key={`${index}-${slot}`}
                    role="img"
                    aria-label={label}
                    title={label}
                    className={clsx(
                      'h-[30px] rounded-[5px] flex items-center justify-center font-[600]',
                      !known &&
                        'bg-newBgLineColor text-textItemBlur font-[400]',
                      known && strength > 0.7 && 'text-white'
                    )}
                    style={
                      known
                        ? { backgroundColor: `rgba(31, 94, 255, ${strength})` }
                        : undefined
                    }
                  >
                    {known ? cell.score.toFixed(1) : ''}
                  </div>
                );
              }),
            ])}
          </div>
          <p className="pt-[10px] text-[13px] text-textItemBlur">
            {t(
              'best_times_legend',
              '1.0 is a usual post. Empty: fewer than {{posts}} posts at that time.',
              { posts: PER_CELL }
            )}
          </p>
        </>
      )}
    </section>
  );
};
