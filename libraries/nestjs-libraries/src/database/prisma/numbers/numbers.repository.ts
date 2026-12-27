import { Injectable } from '@nestjs/common';
import { PrismaRepository } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';

export interface DayNumbers {
  date: string; // YYYY-MM-DD
  views?: number;
  engagement?: number;
  follows?: number;
}

export interface PostTotals {
  views?: number;
  reactions?: number;
  comments?: number;
  clicks?: number;
}

export type PostSort = keyof PostTotals;

@Injectable()
export class NumbersRepository {
  constructor(
    private _pageDay: PrismaRepository<'pageDay'>,
    private _postNumbers: PrismaRepository<'postNumbers'>,
    private _integration: PrismaRepository<'integration'>,
    private _post: PrismaRepository<'post'>
  ) {}

  // The Pages of every workspace, in batches, for the daily collection
  pagesToCollect(providers: string[], after: string | undefined, take: number) {
    return this._integration.model.integration.findMany({
      where: {
        providerIdentifier: { in: providers },
        deletedAt: null,
        disabled: false,
        refreshNeeded: false,
        inBetweenSteps: false,
        ...(after ? { id: { gt: after } } : {}),
      },
      orderBy: { id: 'asc' },
      take,
      select: { id: true, organizationId: true },
    });
  }

  pages(orgId: string, providers: string[], customer?: string) {
    return this._integration.model.integration.findMany({
      where: {
        organizationId: orgId,
        providerIdentifier: { in: providers },
        deletedAt: null,
        ...(customer ? { customerId: customer } : {}),
      },
      select: {
        id: true,
        name: true,
        customName: true,
        picture: true,
        disabled: true,
        refreshNeeded: true,
        inBetweenSteps: true,
      },
    });
  }

  async lastDay(integrationId: string) {
    return (
      await this._pageDay.model.pageDay.findFirst({
        where: { integrationId },
        orderBy: { date: 'desc' },
        select: { date: true },
      })
    )?.date;
  }

  // The platform corrects its last days, so a day can be saved again
  async saveDays(integrationId: string, days: DayNumbers[]) {
    const { count } = await this._pageDay.model.pageDay.createMany({
      data: days.map((day) => ({ integrationId, ...day })),
      skipDuplicates: true,
    });
    if (count === days.length) {
      return;
    }
    for (const { date, ...numbers } of days.slice(-7)) {
      await this._pageDay.model.pageDay.update({
        where: { integrationId_date: { integrationId, date } },
        data: numbers,
      });
    }
  }

  savePost(postId: string, totals: PostTotals) {
    return this._postNumbers.model.postNumbers.upsert({
      where: { postId },
      create: { postId, ...totals },
      update: totals,
    });
  }

  bounds(ids: string[]) {
    return this._pageDay.model.pageDay.groupBy({
      by: ['integrationId'],
      where: { integrationId: { in: ids } },
      _min: { date: true },
      _max: { date: true },
    });
  }

  // after < date <= to
  totalsByPage(ids: string[], after: string, to: string) {
    return this._pageDay.model.pageDay.groupBy({
      by: ['integrationId'],
      where: { integrationId: { in: ids }, date: { gt: after, lte: to } },
      _sum: { views: true, engagement: true, follows: true },
    });
  }

  totalsByDay(ids: string[], after: string, to: string) {
    return this._pageDay.model.pageDay.groupBy({
      by: ['date'],
      where: { integrationId: { in: ids }, date: { gt: after, lte: to } },
      orderBy: { date: 'asc' },
      _sum: { views: true, engagement: true, follows: true },
    });
  }

  private published(orgId: string, ids: string[], from: Date, to?: Date) {
    return {
      organizationId: orgId,
      integrationId: { in: ids },
      state: 'PUBLISHED' as const,
      deletedAt: null as null,
      parentPostId: null as null,
      publishDate: { gte: from, ...(to ? { lt: to } : {}) },
    };
  }

  postsByPage(orgId: string, ids: string[], from: Date, to: Date) {
    return this._post.model.post.groupBy({
      by: ['integrationId'],
      where: this.published(orgId, ids, from, to),
      _count: { _all: true },
    });
  }

  bestPosts(
    orgId: string,
    ids: string[],
    from: Date,
    to: Date,
    sort: PostSort,
    take: number
  ) {
    return this._postNumbers.model.postNumbers.findMany({
      where: {
        [sort]: { gt: 0 },
        post: this.published(orgId, ids, from, to),
      },
      orderBy: [{ [sort]: 'desc' }, { postId: 'asc' }],
      take,
      select: {
        views: true,
        reactions: true,
        comments: true,
        clicks: true,
        post: {
          select: {
            id: true,
            group: true,
            content: true,
            image: true,
            publishDate: true,
            releaseURL: true,
            integrationId: true,
          },
        },
      },
    });
  }

  // When posts went out and how many saw them, for the best days and hours
  postTimes(orgId: string, ids: string[], from: Date, take: number) {
    return this._postNumbers.model.postNumbers.findMany({
      where: { views: { not: null }, post: this.published(orgId, ids, from) },
      orderBy: { post: { publishDate: 'desc' } },
      take,
      select: {
        views: true,
        post: { select: { publishDate: true, integrationId: true } },
      },
    });
  }
}
