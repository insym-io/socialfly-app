'use client';

import React, { FC, ReactNode } from 'react';
import clsx from 'clsx';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  planName,
  pricing,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';

export type BillingPeriod = 'MONTHLY' | 'YEARLY';

export const planPrice = (tier: string, period: BillingPeriod) =>
  period === 'YEARLY' ? pricing[tier].year_price : pricing[tier].month_price;

const usePlanAudience = (tier: string) => {
  const t = useT();
  return (
    {
      STANDARD: t('plan_for_solo', 'For one person with a few Pages'),
      TEAM: t('plan_for_team', 'For a business that works together'),
      PRO: t('plan_for_agency', "For people who run clients' Pages"),
    } as Record<string, string>
  )[tier];
};

// Only what the plan really gives, read from the limits the server enforces
export const usePlanFeatures = (tier: string) => {
  const t = useT();
  const plan = pricing[tier];
  return [
    t('plan_pages', '{{count}} Facebook Pages', { count: plan.channel }),
    plan.team_members
      ? t('plan_people_unlimited', 'As many people as you need')
      : t('plan_people_one', 'One person'),
    ...(plan.posts_per_month > 10000
      ? [t('plan_posts_unlimited', 'Unlimited posts')]
      : []),
    t('plan_calendar', 'Calendar, first comments and statistics'),
    ...(plan.autoPost
      ? [t('plan_auto_post', 'Automatic posts from your website')]
      : []),
  ];
};

export const PlanFeatures: FC<{ tier: string }> = ({ tier }) => (
  <ul className="flex flex-col gap-[10px] text-[14px] leading-[20px]">
    {usePlanFeatures(tier).map((feature) => (
      <li key={feature} className="flex gap-[10px]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
          className="shrink-0 text-textItemFocused"
        >
          <path
            d="M4.5 10.5L8.25 14.25L15.5 6.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {feature}
      </li>
    ))}
  </ul>
);

export const PlanHeading: FC<{
  tier: string;
  period: BillingPeriod;
  badge?: ReactNode;
}> = ({ tier, period, badge }) => {
  const t = useT();
  const audience = usePlanAudience(tier);
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-[10px] min-h-[26px]">
        <h3 className="text-[18px] font-[700]">{planName(tier)}</h3>
        {badge}
      </div>
      <div className="text-[14px] text-textItemBlur">{audience}</div>
      <div className="mt-[16px] flex items-baseline gap-[6px]">
        <span className="text-[36px] leading-[1.1] font-[700] tracking-[-0.02em] tabular-nums">
          ${planPrice(tier, period)}
        </span>
        <span className="text-[14px] text-textItemBlur">
          {period === 'YEARLY'
            ? t('plan_a_year', 'a year')
            : t('plan_a_month', 'a month')}
        </span>
      </div>
    </div>
  );
};

export const PeriodSwitch: FC<{
  value: BillingPeriod;
  onChange: (value: BillingPeriod) => void;
}> = ({ value, onChange }) => {
  const t = useT();
  return (
    <div
      role="radiogroup"
      aria-label={t('plan_pay_every', 'How often you pay')}
      className="flex p-[4px] rounded-[12px] border border-newTableBorder text-[14px] font-[600] select-none"
    >
      {(['MONTHLY', 'YEARLY'] as const).map((period) => (
        <button
          key={period}
          type="button"
          role="radio"
          aria-checked={value === period}
          onClick={() => onChange(period)}
          className={clsx(
            'h-[36px] px-[14px] rounded-[8px] flex flex-1 items-center justify-center gap-[8px] whitespace-nowrap transition-colors',
            value === period
              ? 'bg-boxFocused text-textItemFocused'
              : 'text-textItemBlur hover:text-newTextColor'
          )}
        >
          {period === 'MONTHLY'
            ? t('billing_monthly', 'Monthly')
            : t('billing_yearly', 'Yearly')}
          {period === 'YEARLY' && (
            <span className="font-[500]">
              {t('plan_two_months_free', '2 months free')}
            </span>
          )}
        </button>
      ))}
    </div>
  );
};
