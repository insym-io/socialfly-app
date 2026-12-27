'use client';

import React, {
  FC,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import useSWR, { useSWRConfig } from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { OrganizationSelector } from '@gitroom/frontend/components/layout/organization.selector';
import { LanguageComponent } from '@gitroom/frontend/components/layout/language.component';
import { AttachToFeedbackIcon } from '@gitroom/frontend/components/new-layout/sentry.feedback.component';
import dynamic from 'next/dynamic';
import { LogoTextComponent } from '@gitroom/frontend/components/ui/logo-text.component';
import {
  planName,
  soldPlans,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import {
  BillingPeriod,
  PeriodSwitch,
  PlanFeatures,
  PlanHeading,
  planPrice,
} from '@gitroom/frontend/components/billing/plan.list';
import clsx from 'clsx';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { FAQComponent } from '@gitroom/frontend/components/billing/faq.component';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useDubClickId } from '@gitroom/frontend/components/layout/dubAnalytics';
import { useXClickId } from '@gitroom/frontend/components/layout/x.pixel.component';
import { useLinkedInClickId } from '@gitroom/frontend/components/layout/linkedin.pixel.component';
import { useTrack } from '@gitroom/react/helpers/use.track';
import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import useCookie from 'react-use-cookie';
import { LogoutComponent } from '@gitroom/frontend/components/layout/logout.component';
import { InvoicesComponent } from '@gitroom/frontend/components/layout/invoices.component';

const ModeComponent = dynamic(
  () => import('@gitroom/frontend/components/layout/mode.component'),
  {
    ssr: false,
  }
);

const EmbeddedBilling = dynamic(
  () =>
    import('@gitroom/frontend/components/billing/embedded.billing').then(
      (mod) => mod.EmbeddedBilling
    ),
  {
    ssr: false,
  }
);

export const FirstBillingComponent = () => {
  const { stripeClient } = useVariables();
  const user = useUser();
  const dub = useDubClickId();
  const [stripe, setStripe] = useState<null | Promise<Stripe>>(null);
  const [stripeFailed, setStripeFailed] = useState(false);
  const [tier, setTier] = useState<string>('STANDARD');
  const [period, setPeriod] = useState<BillingPeriod>('MONTHLY');
  const fetch = useFetch();
  const { mutate } = useSWRConfig();
  const t = useT();
  const [datafast_visitor_id] = useCookie('datafast_visitor_id', '');
  const [datafast_session_id] = useCookie('datafast_session_id', '');
  const [fbc] = useCookie('_fbc', '');
  const [fbp] = useCookie('_fbp', '');
  const twclid = useXClickId();
  const li_fat_id = useLinkedInClickId();
  const track = useTrack();
  // a declined card is submitted again, the checkout started once
  const checkoutTracked = useRef(false);

  const trackCheckout = useCallback(() => {
    if (checkoutTracked.current) {
      return;
    }
    checkoutTracked.current = true;
    track(TrackEnum.InitiateCheckout, {
      value: planPrice(tier, period),
      currency: 'USD',
    });
  }, [track, tier, period]);

  useEffect(() => {
    const stripePromise = loadStripe(stripeClient);
    stripePromise.catch(() => setStripeFailed(true));
    setStripe(stripePromise);
  }, []);

  const loadCheckout = useCallback(async () => {
    return (
      await fetch('/billing/embedded', {
        method: 'POST',
        body: JSON.stringify({
          billing: tier,
          period: period,
          ...(datafast_visitor_id && datafast_session_id
            ? { datafast_visitor_id, datafast_session_id }
            : {}),
          ...(dub ? { dub } : {}),
          ...(fbc ? { fbc } : {}),
          ...(fbp ? { fbp } : {}),
          ...(twclid ? { twclid } : {}),
          ...(li_fat_id ? { li_fat_id } : {}),
        }),
      })
    ).json();
  }, [tier, period]);


  const { data, isLoading } = useSWR(
    `/billing-${tier}-${period}`,
    loadCheckout,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
      refreshWhenOffline: false,
      refreshWhenHidden: false,
    }
  );

  useEffect(() => {
    if (data?.blocked) {
      mutate('/user/self');
    }
  }, [data?.blocked, mutate]);

  return (
    <div className="blurMe flex flex-1 flex-col rounded-[16px] mobile:rounded-none bg-newBgColorInner">
      <div className="h-[64px] shrink-0 px-[24px] mobile:px-[16px] flex items-center border-b border-newTableBorder">
        <div className="flex-1 min-w-0 mobile:[&_div]:text-[18px]">
          <LogoTextComponent />
        </div>
        <div className="flex items-center gap-[18px] mobile:gap-[14px] text-textItemBlur">
          <OrganizationSelector />
          <InvoicesComponent />
          <div className="hover:text-newTextColor">
            <ModeComponent />
          </div>
          <LanguageComponent />
          <AttachToFeedbackIcon />
          <div className="text-[14px] font-[600] hover:text-newTextColor">
            <LogoutComponent isShort={true} />
          </div>
        </div>
      </div>
      <div className="w-full max-w-[1080px] mx-auto px-[24px] mobile:px-[16px] pt-[48px] mobile:pt-[28px] pb-[64px]">
        <div className="flex items-end gap-[24px] mobile:flex-col mobile:items-stretch mobile:gap-[20px]">
          <div className="flex-1">
            <h1 className="text-[32px] mobile:text-[26px] leading-[1.2] font-[700] tracking-[-0.02em] text-balance">
              {t('plan_choose', 'Choose your plan')}
            </h1>
            <p className="mt-[8px] text-[16px] leading-[1.5] text-textItemBlur">
              {user?.allowTrial
                ? t(
                    'plan_trial_line',
                    'The first 7 days are free. Cancel before they end and you pay nothing.'
                  )
                : t(
                    'plan_change_line',
                    'Change or cancel your plan at any time.'
                  )}
            </p>
          </div>
          <PeriodSwitch value={period} onChange={setPeriod} />
        </div>
        <div className="mt-[32px] mobile:mt-[24px] grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[48px] tablet:grid-cols-1 tablet:gap-[32px]">
          <div
            role="radiogroup"
            aria-label={t('plan_choose', 'Choose your plan')}
            className="flex flex-col gap-[10px] self-start"
          >
            {soldPlans.map((key) => (
              <PlanOption
                key={key}
                tier={key}
                period={period}
                selected={key === tier}
                onSelect={() => setTier(key)}
              />
            ))}
          </div>
          <div className="min-w-0">
            {data?.blocked ? (
              <PaymentMessage>
                {t(
                  'billing_other_account_subscribed',
                  'Another account with this email already has an active subscription. Please log off and sign in to that account to manage your subscription.'
                )}
              </PaymentMessage>
            ) : stripeFailed ? (
              <PaymentMessage>
                {t(
                  'billing_stripe_load_failed',
                  'The payment form could not be loaded. Please disable ad blockers or privacy extensions for this page and reload.'
                )}
              </PaymentMessage>
            ) : !isLoading && data?.client_secret && stripe ? (
              <EmbeddedBilling
                stripe={stripe}
                secret={data.client_secret}
                planLabel={planName(tier)}
                showCoupon={period === 'MONTHLY'}
                autoApplyCoupon={data.auto_apply_coupon}
                onSubmit={trackCheckout}
              />
            ) : !isLoading ? (
              <PaymentMessage>
                {t(
                  'plan_payment_unavailable',
                  'The payment form could not be opened. Reload the page to try again.'
                )}
              </PaymentMessage>
            ) : (
              <LoadingComponent />
            )}
          </div>
        </div>
        <FAQComponent />
      </div>
    </div>
  );
};

const PaymentMessage: FC<{ children: ReactNode }> = ({ children }) => (
  <div
    role="alert"
    className="p-[20px] rounded-[14px] border border-newTableBorder text-[15px] leading-[1.5]"
  >
    {children}
  </div>
);

const PlanOption: FC<{
  tier: string;
  period: BillingPeriod;
  selected: boolean;
  onSelect: () => void;
}> = ({ tier, period, selected, onSelect }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    onClick={onSelect}
    className={clsx(
      'relative text-start p-[20px] mobile:p-[16px] rounded-[14px] border transition-colors',
      selected
        ? 'border-btnPrimary bg-btnPrimary/10'
        : 'border-newTableBorder hover:bg-boxHover'
    )}
  >
    <PlanHeading tier={tier} period={period} />
    <span
      className={clsx(
        'absolute top-[20px] end-[20px] w-[22px] h-[22px] rounded-full border-2 flex items-center justify-center',
        selected ? 'border-btnPrimary bg-btnPrimary' : 'border-textItemBlur/60'
      )}
    >
      {selected && <span className="w-[8px] h-[8px] rounded-full bg-white" />}
    </span>
    {selected && (
      <div className="mt-[18px]">
        <PlanFeatures tier={tier} />
      </div>
    )}
  </button>
);
