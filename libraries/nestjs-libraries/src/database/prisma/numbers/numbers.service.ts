import { Injectable } from '@nestjs/common';
import { Organization } from '@prisma/client';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { ioRedis } from '@gitroom/nestjs-libraries/redis/redis.service';
import { stripHtmlValidation } from '@gitroom/helpers/utils/strip.html.validation';
import { IntegrationManager } from '@gitroom/nestjs-libraries/integrations/integration.manager';
import { AnalyticsData } from '@gitroom/nestjs-libraries/integrations/social/social.integrations.interface';
import { IntegrationService } from '@gitroom/nestjs-libraries/database/prisma/integrations/integration.service';
import { PostsService } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.service';
import {
  DayNumbers,
  NumbersRepository,
  PostSort,
  PostTotals,
} from '@gitroom/nestjs-libraries/database/prisma/numbers/numbers.repository';

dayjs.extend(utc);

// Platforms whose daily numbers carry a `key`, see AnalyticsData
const PROVIDERS = ['facebook'];
const DAY = 'YYYY-MM-DD';
const HOUR = 3600;

const sum = (values: Array<number | null | undefined>) =>
  values.reduce<number>((all, value) => all + (value || 0), 0);

// The numbers of every Page, collected once a day and stored, so many Pages
// open at once without asking the platform for each of them
@Injectable()
export class NumbersService {
  constructor(
    private _numbersRepository: NumbersRepository,
    private _integrationService: IntegrationService,
    private _integrationManager: IntegrationManager,
    private _postsService: PostsService
  ) {}

  private stateKey(integrationId: string) {
    return `numbers:${integrationId}`;
  }

  // One batch of the daily collection, returns where the next one starts
  async collectBatch(after?: string, take = 5): Promise<string | null> {
    const pages = await this._numbersRepository.pagesToCollect(
      PROVIDERS,
      after,
      take
    );
    for (const page of pages) {
      await this.collect(page.organizationId, page.id);
    }
    return pages.length === take ? pages[pages.length - 1].id : null;
  }

  // Once a day for a Page, whoever asks. The state is 'running', 'failed' or
  // the time of the last collection.
  async collect(orgId: string, integrationId: string) {
    const state = this.stateKey(integrationId);
    if (!(await ioRedis.set(state, 'running', 'EX', HOUR / 2, 'NX'))) {
      return;
    }

    try {
      await this.collectDays(orgId, integrationId);
      await this.collectPosts(orgId, integrationId);
      await ioRedis.set(state, new Date().toISOString(), 'EX', 20 * HOUR);
    } catch (err) {
      console.error('Collecting the numbers of a Page failed:', {
        integrationId,
        message: (err as Error)?.message,
      });
      await ioRedis.set(state, 'failed', 'EX', HOUR);
    }
  }

  private async collectDays(orgId: string, integrationId: string) {
    const last = await this._numbersRepository.lastDay(integrationId);
    const days = last && dayjs.utc().diff(dayjs.utc(last), 'day') < 5 ? 7 : 90;

    // refreshes the token when it has to
    const recent = await this._integrationService.checkAnalytics(
      { id: orgId } as Organization,
      integrationId,
      String(days)
    );
    if (!recent.length) {
      return;
    }

    // The first time also the 90 days before, so there is a comparison
    let earlier: AnalyticsData[] = [];
    if (!last) {
      const page = await this._integrationService.getIntegrationById(
        orgId,
        integrationId
      );
      earlier =
        (await this._integrationManager
          .getSocialIntegration(page!.providerIdentifier)
          .analytics?.(page!.internalId, page!.token, 90, 90)
          .catch((): AnalyticsData[] => [])) || [];
    }

    const byDate = new Map<string, DayNumbers>();
    for (const { key, data } of [...earlier, ...recent]) {
      if (!key) {
        continue;
      }
      for (const point of data || []) {
        const day = byDate.get(point.date) || { date: point.date };
        day[key] = Math.round(Number(point.total) || 0);
        byDate.set(point.date, day);
      }
    }

    const list = [...byDate.values()].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    if (list.length) {
      await this._numbersRepository.saveDays(integrationId, list);
    }
  }

  // Posts of the last 30 days, older ones hardly change any more
  private async collectPosts(orgId: string, integrationId: string) {
    const posts = await this._postsService.getPublishedPostIds(
      orgId,
      integrationId,
      dayjs().subtract(30, 'day').toDate(),
      50
    );
    for (const { id } of posts) {
      const metrics = await this._postsService.checkPostAnalytics(
        orgId,
        id,
        30
      );
      if (!Array.isArray(metrics) || !metrics.length) {
        continue;
      }
      const value = (...labels: string[]) => {
        const metric = metrics.find((p) => labels.includes(p.label));
        const total = Number(metric?.total ?? metric?.data?.[0]?.total);
        return metric && Number.isFinite(total) ? Math.round(total) : undefined;
      };
      const totals: PostTotals = {
        // people who saw it; for a video, how often it was played
        views: value('Impressions', 'Plays', 'Views'),
        reactions: value('Reactions'),
        comments: value('Comments'),
        clicks: value('Clicks'),
      };
      await this._numbersRepository.savePost(id, totals);
    }
  }

  private async pages(orgId: string, customer?: string) {
    return this._numbersRepository.pages(orgId, PROVIDERS, customer);
  }

  // Pages that were not collected in the last day, a new one for example.
  // Not awaited: the screen asks again while `collecting` is true.
  private async collectMissing(
    orgId: string,
    pages: Awaited<ReturnType<NumbersRepository['pages']>>
  ) {
    const active = pages.filter(
      (p) => !p.disabled && !p.refreshNeeded && !p.inBetweenSteps
    );
    if (!active.length) {
      return { collecting: false, updated: undefined as string | undefined };
    }

    const states = await ioRedis.mget(active.map((p) => this.stateKey(p.id)));
    const missing = active.filter((_, index) => !states[index]);
    if (missing.length) {
      (async () => {
        for (const page of missing) {
          await this.collect(orgId, page.id);
        }
      })().catch((err) => console.error('Collecting numbers failed:', err));
    }

    return {
      collecting: !!missing.length || states.includes('running'),
      // the oldest one, so the time shown is true for every Page
      updated: states
        .filter((p): p is string => !!p && p !== 'running' && p !== 'failed')
        .sort()[0],
    };
  }

  // `days` up to the last day the platform has given numbers for: a window that
  // ends today would compare five days with seven and show a drop. Or one whole
  // month, for the report. `after` and `before` are the days just before each
  // period starts.
  private async window(ids: string[], days: number, month?: string) {
    const bounds = await this._numbersRepository.bounds(ids);
    const last = bounds.reduce(
      (all, p) => ((p._max.date || '') > all ? p._max.date! : all),
      ''
    );
    if (!last) {
      return undefined;
    }
    const first = month ? dayjs.utc(`${month}-01`) : undefined;
    const end = first ? first.endOf('month').startOf('day') : dayjs.utc(last);
    const from = first || end.subtract(days - 1, 'day');
    const previousFrom = first
      ? first.subtract(1, 'month')
      : from.subtract(days, 'day');
    return {
      to: end.format(DAY),
      after: from.subtract(1, 'day').format(DAY),
      before: previousFrom.subtract(1, 'day').format(DAY),
      // one Page without the earlier days would make the rest look like growth
      comparable: bounds.every(
        (p) => (p._min.date || '') <= previousFrom.add(1, 'day').format(DAY)
      ),
      from,
      previousFrom,
      end: end.add(1, 'day'),
    };
  }

  // 'YYYY-MM' or nothing
  private month(month?: string) {
    return /^20\d\d-(0[1-9]|1[0-2])$/.test(month || '') ? month : undefined;
  }

  private days(days: number) {
    return [7, 30, 90].includes(days) ? days : 30;
  }

  async overview(
    orgId: string,
    wanted: number,
    customer?: string,
    month?: string
  ) {
    const days = this.days(wanted);
    const pages = await this.pages(orgId, customer);
    const ids = pages.map((p) => p.id);
    const state = await this.collectMissing(orgId, pages);
    const window = await this.window(ids, days, this.month(month));
    const base = {
      ...state,
      days,
      pages: pages.map(({ customName, name, ...page }) => ({
        ...page,
        name: customName || name,
        connected: !page.refreshNeeded && !page.disabled,
      })),
    };
    if (!window) {
      return { ...base, numbers: null };
    }

    const { after, before, to } = window;
    const [now, earlier, series, posts, postsEarlier] = await Promise.all([
      this._numbersRepository.totalsByPage(ids, after, to),
      this._numbersRepository.totalsByPage(ids, before, after),
      this._numbersRepository.totalsByDay(ids, after, to),
      this._numbersRepository.postsByPage(
        orgId,
        ids,
        window.from.toDate(),
        window.end.toDate()
      ),
      this._numbersRepository.postsByPage(
        orgId,
        ids,
        window.previousFrom.toDate(),
        window.from.toDate()
      ),
    ]);

    const total = (rows: typeof now, published: typeof posts) => ({
      views: sum(rows.map((p) => p._sum.views)),
      engagement: sum(rows.map((p) => p._sum.engagement)),
      follows: sum(rows.map((p) => p._sum.follows)),
      posts: sum(published.map((p) => p._count._all)),
    });
    const of = (id: string, rows: typeof now, published: typeof posts) =>
      total(
        rows.filter((p) => p.integrationId === id),
        published.filter((p) => p.integrationId === id)
      );

    return {
      ...base,
      numbers: {
        from: window.from.format(DAY),
        to,
        totals: total(now, posts),
        previous: window.comparable ? total(earlier, postsEarlier) : null,
        series: series.map((p) => ({
          date: p.date,
          views: p._sum.views || 0,
          engagement: p._sum.engagement || 0,
          follows: p._sum.follows || 0,
        })),
        pages: ids
          .filter((id) => now.some((p) => p.integrationId === id))
          .map((id) => ({
            id,
            ...of(id, now, posts),
            previous: window.comparable
              ? of(id, earlier, postsEarlier)
              : null,
          })),
      },
    };
  }

  async bestPosts(
    orgId: string,
    wanted: number,
    sort: string,
    customer?: string,
    wantedMonth?: string
  ) {
    const by: PostSort = ['reactions', 'comments', 'clicks'].includes(sort)
      ? (sort as PostSort)
      : 'views';
    const ids = (await this.pages(orgId, customer)).map((p) => p.id);
    const month = this.month(wantedMonth);
    const first = month && dayjs.utc(`${month}-01`);
    const list = await this._numbersRepository.bestPosts(
      orgId,
      ids,
      (first || dayjs.utc().subtract(this.days(wanted), 'day')).toDate(),
      first ? first.add(1, 'month').toDate() : new Date(),
      by,
      10
    );

    return list.map(({ post, ...totals }) => {
      let media: { path?: string; thumbnail?: string } | undefined;
      try {
        media = JSON.parse(post.image || '[]')?.[0];
      } catch (err) {
        media = undefined;
      }
      return {
        ...totals,
        id: post.id,
        group: post.group,
        integrationId: post.integrationId,
        publishDate: post.publishDate,
        releaseURL: post.releaseURL,
        // by characters, so an emoji is never cut in half
        content: Array.from(
          stripHtmlValidation('normal', post.content || '', true)
        )
          .slice(0, 200)
          .join(''),
        image: media?.thumbnail || media?.path || '',
      };
    });
  }

  async postTimes(orgId: string, customer?: string) {
    const ids = (await this.pages(orgId, customer)).map((p) => p.id);
    return (
      await this._numbersRepository.postTimes(
        orgId,
        ids,
        dayjs.utc().subtract(180, 'day').toDate(),
        2000
      )
    ).map(({ views, post }) => ({
      views,
      date: post.publishDate,
      integrationId: post.integrationId,
    }));
  }
}
