'use client';

import React, { FC, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@gitroom/react/form/button';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Subscription } from '@prisma/client';
import { useDebouncedCallback } from 'use-debounce';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { useToaster } from '@gitroom/react/toaster/toaster';
import clsx from 'clsx';
import {
  planName,
  pricing,
  soldPlans,
} from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { FAQComponent } from '@gitroom/frontend/components/billing/faq.component';
import {
  BillingPeriod,
  PeriodSwitch,
  PlanFeatures,
  PlanHeading,
  planPrice,
} from '@gitroom/frontend/components/billing/plan.list';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';
import { BillingHistory } from '@gitroom/frontend/components/billing/billing.history.component';
import useSWR, { useSWRConfig } from 'swr';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useRouter, useSearchParams } from 'next/navigation';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { useFireEvents } from '@gitroom/helpers/utils/use.fire.events';
import { useUtmUrl } from '@gitroom/helpers/utils/utm.saver';
import { useTrack } from '@gitroom/react/helpers/use.track';
import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { FinishTrial } from '@gitroom/frontend/components/billing/finish.trial';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { timer } from '@gitroom/helpers/utils/timer';
import { useDubClickId } from '@gitroom/frontend/components/layout/dubAnalytics';
import { useXClickId } from '@gitroom/frontend/components/layout/x.pixel.component';
import { useLinkedInClickId } from '@gitroom/frontend/components/layout/linkedin.pixel.component';
import { LogoutComponent } from '@gitroom/frontend/components/layout/logout.component';
import useCookie from 'react-use-cookie';
import { usePaymentAction } from '@gitroom/frontend/components/billing/use.payment.action';

type SubscriptionWithPlatform = Subscription & {
  platform?: 'web' | 'mobile';
};

export const Prorate: FC<{
  period: 'MONTHLY' | 'YEARLY';
  pack: 'STANDARD' | 'PRO';
}> = (props) => {
  const { period, pack } = props;
  const t = useT();
  const fetch = useFetch();
  const [price, setPrice] = useState<number | false>(false);
  const calculatePrice = useDebouncedCallback(async () => {
    setPrice(
      (
        await (
          await fetch('/billing/prorate', {
            method: 'POST',
            body: JSON.stringify({
              period,
              billing: pack,
            }),
          })
        ).json()
      ).price
    );
  }, 500);
  useEffect(() => {
    setPrice(false);
    calculatePrice();
  }, [period, pack]);
  // nothing is shown while the preview loads, the price is missing when it fails
  if (typeof price !== 'number') {
    return null;
  }
  return (
    <div className="animate-fadeIn">
      {t('pay_today', 'Pay Today')} ${Math.max(price, 0).toFixed(2)}
    </div>
  );
};

const useRenewal = () => {
  const fetch = useFetch();
  return useSWR<{
    renewsAt: number | null;
    trialing: boolean;
    unpaid: boolean;
  }>(
    '/billing/renewal',
    async () => {
      const response = await fetch('/billing/renewal');
      if (!response.ok) {
        throw new Error('Failed to load renewal date');
      }
      return response.json();
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  );
};

// how much of the plan's Pages is used
const PagesUsed: FC<{ total: number }> = ({ total }) => {
  const t = useT();
  const { data } = useIntegrationList();
  const used = (data || []).filter((p: { disabled: boolean }) => !p.disabled)
    .length;
  return (
    <div className="flex flex-col gap-[8px]">
      <div className="text-[14px]">
        {t('plan_pages_used', '{{used}} of {{total}} Pages connected', {
          used,
          total,
        })}
      </div>
      <div
        aria-hidden="true"
        className="h-[8px] rounded-full bg-boxHover overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-btnPrimary"
          style={{ width: `${Math.min(100, (used / (total || 1)) * 100)}%` }}
        />
      </div>
    </div>
  );
};

const Panel: FC<{ children: ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <section
    className={clsx(
      'rounded-[14px] border border-newTableBorder p-[24px] mobile:p-[16px]',
      className
    )}
  >
    {children}
  </section>
);

// ULTIMATE is the account we give partners: everything, nothing to pay
const PartnerPlan: FC<{ total: number }> = ({ total }) => {
  const t = useT();
  return (
    <Panel className="flex flex-col gap-[24px] max-w-[640px]">
      <div>
        <h2 className="text-[24px] leading-[1.25] font-[700] tracking-[-0.01em]">
          {t('partner_title', 'You have a partner account')}
        </h2>
        <p className="mt-[8px] text-[15px] leading-[1.5] text-textItemBlur">
          {t(
            'partner_text',
            'Everything in SocialFLy is included and there is nothing to pay. We never ask partners for a card.'
          )}
        </p>
      </div>
      <PagesUsed total={total} />
      <PlanFeatures tier="ULTIMATE" />
    </Panel>
  );
};

type PlanAction = {
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  variant: 'primary' | 'simple';
};

const PlanColumn: FC<{
  tier: string;
  period: BillingPeriod;
  current: boolean;
  action: PlanAction;
  loading: boolean;
  disabled: boolean;
  note?: ReactNode;
}> = ({ tier, period, current, action, loading, disabled, note }) => {
  const t = useT();
  return (
    <div
      className={clsx(
        'flex flex-col p-[24px] mobile:p-[16px]',
        current && 'bg-btnPrimary/10'
      )}
    >
      <PlanHeading
        tier={tier}
        period={period}
        badge={
          current && (
            <span className="px-[8px] h-[24px] rounded-[8px] flex items-center bg-boxFocused text-textItemFocused text-[13px] font-[600]">
              {t('plan_yours', 'Your plan')}
            </span>
          )
        }
      />
      <div className="mt-[20px] min-h-[72px] mobile:min-h-0">
        {!action.disabled || !current ? (
          <Button
            className="w-full !h-[44px]"
            secondary={action.variant === 'simple'}
            onClick={action.onClick}
            loading={loading}
            disabled={disabled}
          >
            {action.label}
          </Button>
        ) : (
          <div className="h-[44px] flex items-center text-[14px] text-textItemBlur">
            {t('plan_in_use', 'You are using this plan')}
          </div>
        )}
        {!!note && (
          <div className="mt-[6px] min-h-[20px] text-center text-[13px] text-textItemBlur">
            {note}
          </div>
        )}
      </div>
      <div className="mt-[16px]">
        <PlanFeatures tier={tier} />
      </div>
    </div>
  );
};

const Accept: FC<{ resolve: (res: boolean) => void }> = ({ resolve }) => {
  const [loading, setLoading] = useState(false);
  const fetch = useFetch();
  const toaster = useToaster();
  const t = useT();

  const apply = useCallback(async () => {
    setLoading(true);
    await fetch('/billing/apply-discount', {
      method: 'POST',
    });

    resolve(true);
    toaster.show(t('plan_offer_applied', 'You pay half price for 3 months'));
  }, []);

  return (
    <div className="flex flex-col gap-[20px] max-w-[440px]">
      <div className="text-[15px] leading-[1.5]">
        {t(
          'plan_offer_text',
          'Stay and pay half price for the next 3 months. Your plan is still active until you choose.'
        )}
      </div>
      <div className="flex gap-[10px] mobile:flex-col">
        <Button loading={loading} onClick={apply} className="flex-1 !h-[44px]">
          {t('plan_offer_accept', 'Pay half for 3 months')}
        </Button>
        <Button
          secondary={true}
          onClick={() => resolve(false)}
          className="flex-1 !h-[44px]"
        >
          {t('plan_offer_decline', 'Cancel my plan')}
        </Button>
      </div>
    </div>
  );
};
export const MainBillingComponent: FC<{
  sub?: SubscriptionWithPlatform;
}> = (props) => {
  const { sub } = props;
  const { isGeneral } = useVariables();
  const { mutate } = useSWRConfig();
  const fetch = useFetch();
  const toast = useToaster();
  const paymentAction = usePaymentAction();
  const user = useUser();
  const dub = useDubClickId();
  const [fbc] = useCookie('_fbc', '');
  const [fbp] = useCookie('_fbp', '');
  const twclid = useXClickId();
  const li_fat_id = useLinkedInClickId();
  const events = useFireEvents();
  const modal = useModals();
  const router = useRouter();
  const utm = useUtmUrl();
  const track = useTrack();
  const t = useT();
  const queryParams = useSearchParams();
  const [finishTrial, setFinishTrial] = useState(
    !!queryParams.get('finishTrial')
  );

  const finishTrialNow = useCallback(async () => {
    if (
      await deleteDialog(
        t(
          'finish_trial_confirmation',
          "Ending the trial charges your plan's first payment today instead of at the end of the trial. Continue?"
        ),
        t('finish_trial_charge_me_now', 'End trial and pay now'),
        t('trial', 'Trial')
      )
    ) {
      setFinishTrial(true);
    }
  }, []);

  const [subscription, setSubscription] = useState<
    SubscriptionWithPlatform | undefined
  >(sub);
  const [loading, setLoading] = useState<boolean>(false);
  // which button started the request, so only that one shows a spinner
  const [clicked, setClicked] = useState('');
  const [period, setPeriod] = useState<'MONTHLY' | 'YEARLY'>(
    subscription?.period || 'MONTHLY'
  );
  const [monthlyOrYearly, setMonthlyOrYearly] = useState<'on' | 'off'>(
    period === 'MONTHLY' ? 'off' : 'on'
  );
  const [initialChannels, setInitialChannels] = useState(
    sub?.totalChannels || 1
  );
  useEffect(() => {
    if (initialChannels !== sub?.totalChannels) {
      setInitialChannels(sub?.totalChannels || 1);
    }
    if (period !== sub?.period) {
      setPeriod(sub?.period || 'MONTHLY');
      setMonthlyOrYearly(
        (sub?.period || 'MONTHLY') === 'MONTHLY' ? 'off' : 'on'
      );
    }
    setSubscription(sub);
  }, [sub]);
  const { data: renewal } = useRenewal();
  // the plan is stored by the Stripe webhook: wait for it, then show it
  const showConfirmedPlan = useCallback(
    async (billing: string, period: string, attempt = 0) => {
      try {
        const current = await (await fetch('/user/subscription')).json();
        if (
          current?.subscription?.subscriptionTier !== billing ||
          current?.subscription?.period !== period
        ) {
          if (attempt < 9) {
            await timer(1000);
            return showConfirmedPlan(billing, period, attempt + 1);
          }
          return;
        }
        mutate('/user/subscription', current, { revalidate: false });
      } catch (err) {}
    },
    []
  );
  const updatePayment = useCallback(async () => {
    const { portal } = await (await fetch('/billing/portal')).json();
    window.location.href = portal;
  }, []);
  const currentPackage = useMemo(() => {
    if (!subscription) {
      return 'FREE';
    }
    if (period === 'YEARLY' && monthlyOrYearly === 'off') {
      return '';
    }
    if (period === 'MONTHLY' && monthlyOrYearly === 'on') {
      return '';
    }
    return subscription?.subscriptionTier;
  }, [subscription, initialChannels, monthlyOrYearly, period]);
  const moveToCheckout = useCallback(
    (billing: 'STANDARD' | 'PRO' | 'FREE', reactivate = false) =>
      async () => {
        if (reactivate) {
          setLoading(true);
          const { cancel_at } = await (
            await fetch('/billing/cancel', {
              method: 'POST',
              body: JSON.stringify({ cancel: false }),
            })
          ).json();
          setSubscription((subs) => ({
            ...subs!,
            cancelAt: cancel_at,
          }));

          toast.show(
            cancel_at
              ? t(
                  'plan_now_ends',
                  'Your plan was already active, so it is now set to end. Choose "Keep this plan" to keep it.'
                )
              : t('plan_kept', 'Your plan continues')
          );
          setLoading(false);
          return;
        }

        const messages = [];
        if (
          !pricing[billing].team_members &&
          pricing[subscription?.subscriptionTier!]?.team_members
        ) {
          let hasMembers = true;
          try {
            const team = await (await fetch('/settings/team')).json();
            hasMembers =
              !Array.isArray(team?.users) ||
              team.users.some(
                (member: { user: { id: string } }) =>
                  member.user.id !== user?.id
              );
          } catch (err: any) {
            // keep the warning when the team cannot be loaded
          }
          if (hasMembers) {
            messages.push(
              t(
                'billing_team_members_lose_access',
                'Your team members will lose access to your organization until you move to a plan that includes team members again.'
              )
            );
          }
        }
        if (subscription?.period === 'YEARLY' && monthlyOrYearly === 'off') {
          messages.unshift(
            t(
              'billing_yearly_to_monthly_credit',
              "Your unused yearly balance becomes account credit and pays for your monthly billing until it runs out. It isn't refunded to your card. To ask for a refund, contact support before switching."
            )
          );
        }
        if (billing === 'FREE') {
          if (
            subscription?.cancelAt ||
            (await deleteDialog(
              `${
                renewal?.unpaid
                  ? t(
                      'billing_cancel_unpaid_confirmation',
                      'Your last payment did not go through, so cancelling takes effect immediately: you will lose access to SocialFLy as soon as you confirm, are you sure?'
                    )
                  : 'Are you sure you want to cancel your subscription?'
              }
              ${messages.join(', ')}`,
              'Yes, cancel',
              'Cancel Subscription',
              'No, keep it'
            ))
          ) {
            try {
              const checkDiscount = await (
                await fetch('/billing/check-discount')
              ).json();
              if (checkDiscount.offerCoupon) {
                const info = await new Promise((res) => {
                  modal.openModal({
                    title: 'Before you cancel',
                    withCloseButton: true,
                    onClose: () => {
                      toast.show(
                        t(
                          'billing_subscription_not_cancelled',
                          'Your subscription was not cancelled'
                        ),
                        'warning'
                      );
                      res(true);
                    },
                    classNames: {
                      modal: 'bg-transparent text-textColor',
                    },
                    children: <Accept resolve={res} />,
                  });
                });

                modal.closeAll();

                if (info) {
                  return;
                }
              }

              events('cancel_subscription');
              setLoading(true);
              const response = await fetch('/billing/cancel', {
                method: 'POST',
                body: JSON.stringify({ cancel: true }),
              });
              if (!response.ok) {
                throw new Error(`status ${response.status}`);
              }
              const { cancel_at } = await response.json();
              if (!subscription?.cancelAt && renewal?.unpaid) {
                window.location.reload();
                return;
              }
              setSubscription((subs) => ({
                ...subs!,
                cancelAt: cancel_at,
              }));
              toast.show(
                cancel_at
                  ? t('plan_will_end', 'Your plan will end on the date shown')
                  : t(
                      'plan_continues_again',
                      'Your plan was already set to end, so it now continues. Choose "Cancel plan" again to end it.'
                    )
              );
            } catch (err) {
              toast.show(
                t(
                  'billing_cancel_failed',
                  'We could not cancel your subscription. Please try again or contact support.'
                ),
                'warning'
              );
            }
            setLoading(false);
          }
          return;
        }
        if (
          messages.length &&
          !(await deleteDialog(messages.join(' '), 'Yes, continue'))
        ) {
          return;
        }
        setLoading(true);
        const { url, portal, blocked, requiresAction, clientSecret } = await (
          await fetch('/billing/subscribe', {
            method: 'POST',
            body: JSON.stringify({
              period: monthlyOrYearly === 'on' ? 'YEARLY' : 'MONTHLY',
              utm,
              billing,
              ...(dub ? { dub } : {}),
              ...(fbc ? { fbc } : {}),
              ...(fbp ? { fbp } : {}),
              ...(twclid ? { twclid } : {}),
              ...(li_fat_id ? { li_fat_id } : {}),
            }),
          })
        ).json();
        if (blocked) {
          setLoading(false);
          await deleteDialog(
            t(
              'billing_other_account_subscribed',
              'Another account with this email already has an active subscription. Please log off and sign in to that account to manage your subscription.'
            ),
            t('ok', 'OK'),
            t('already_subscribed', 'Already subscribed')
          );
          return;
        }
        if (url) {
          await track(TrackEnum.InitiateCheckout, {
            value:
              pricing[billing][
                monthlyOrYearly === 'on' ? 'year_price' : 'month_price'
              ],
            currency: 'USD',
          });
          window.location.href = url;
          return;
        }
        if (portal) {
          if (
            await deleteDialog(
              'We could not charge your credit card, please update your payment method',
              'Update',
              'Payment Method Required'
            )
          ) {
            window.open(portal);
          }
        } else {
          if (requiresAction) {
            const { error } = await paymentAction(clientSecret);
            if (error) {
              toast.show(error, 'warning');
              setLoading(false);
              return;
            }
          }
          setPeriod(monthlyOrYearly === 'on' ? 'YEARLY' : 'MONTHLY');
          setSubscription((subs) => ({
            ...subs!,
            subscriptionTier: billing,
            cancelAt: null,
          }));
          mutate(
            '/user/self',
            {
              ...user,
              tier: billing,
            },
            {
              revalidate: false,
            }
          );
          mutate('/billing/invoices');
          mutate('/billing/renewal');
          showConfirmedPlan(
            billing,
            monthlyOrYearly === 'on' ? 'YEARLY' : 'MONTHLY'
          );
          toast.show('Subscription updated successfully');
        }
        setLoading(false);
      },
    [monthlyOrYearly, subscription, user, utm, paymentAction, renewal]
  );
  if (user?.isLifetime) {
    router.replace('/');
    return null;
  }
  if (subscription?.platform && subscription.platform !== 'web') {
    return (
      <div className="flex flex-col gap-[16px]">
        <div className="text-[20px]">{t('plans', 'Plans')}</div>
        <div className="flex flex-col items-center gap-[8px] rounded-[8px] bg-newBgColorInner p-[24px] text-center">
          <div className="text-[18px]">
            {t('subscription_managed_by', 'Your subscription is managed by')}{' '}
            <span className="capitalize">{subscription.provider}</span>
          </div>
          <div className="text-[14px] opacity-70">
            {t(
              'subscription_manage_on_platform',
              'Please go to {{platform}} to manage it',
              { platform: subscription.platform }
            )}
          </div>
        </div>
        <FAQComponent />
        <div className="flex justify-center mt-[20px]">
          <LogoutComponent />
        </div>
      </div>
    );
  }
  if (subscription?.subscriptionTier === 'ULTIMATE') {
    return <PartnerPlan total={subscription.totalChannels} />;
  }
  const yearly = monthlyOrYearly === 'on';
  const shownPeriod: BillingPeriod = yearly ? 'YEARLY' : 'MONTHLY';
  const tiers: string[] = [...soldPlans];
  const currentTier = subscription?.subscriptionTier || 'FREE';

  const planAction = (name: string): PlanAction => {
    if (currentPackage === name && subscription?.cancelAt) {
      return {
        label: t('plan_keep', 'Keep this plan'),
        onClick: moveToCheckout('FREE', true),
        variant: 'primary',
      };
    }
    if (currentPackage === name) {
      return {
        label: t('billing_current_plan', 'Current Plan'),
        disabled: true,
        variant: 'simple',
      };
    }
    const direction = tiers.indexOf(name) - tiers.indexOf(currentTier);
    return {
      label: !subscription
        ? user?.tier?.current === 'FREE' && user.allowTrial
          ? t('plan_start_trial', 'Start 7 days free')
          : t('plan_choose_named', 'Choose {{plan}}', { plan: planName(name) })
        : direction > 0
        ? t('plan_move_to', 'Move to {{plan}}', { plan: planName(name) })
        : direction < 0
        ? t('plan_move_to', 'Move to {{plan}}', { plan: planName(name) })
        : yearly
        ? t('billing_switch_to_yearly', 'Switch to yearly')
        : t('billing_switch_to_monthly', 'Switch to monthly'),
      onClick: moveToCheckout(name as 'STANDARD' | 'PRO'),
      variant: !!subscription && direction < 0 ? 'simple' : 'primary',
    };
  };

  return (
    <div className="flex flex-col gap-[24px] w-full max-w-[1120px]">
      {finishTrial && (
        <FinishTrial
          close={() => {
            setFinishTrial(false);
            mutate('/user/self');
            mutate('/billing/invoices');
            mutate('/billing/renewal');
          }}
        />
      )}
      {!!subscription?.id && (
        <Panel className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[32px] mobile:grid-cols-1 mobile:gap-[20px]">
          <div className="flex flex-col gap-[4px]">
            <h2 className="text-[24px] leading-[1.25] font-[700] tracking-[-0.01em]">
              {t('plan_on', 'You are on {{plan}}', {
                plan: planName(currentTier),
              })}
            </h2>
            <div className="text-[15px] leading-[1.5] text-textItemBlur">
              {subscription.cancelAt
                ? t(
                    'plan_ends_on',
                    'Your plan ends on {{date}}. You will not be charged again.',
                    { date: fromUtc(subscription.cancelAt).format('D MMMM YYYY') }
                  )
                : !renewal?.renewsAt
                ? ''
                : renewal.trialing
                ? t(
                    'plan_trial_ends_on',
                    'Free until {{date}}, then ${{price}} {{period}}.',
                    {
                      date: fromUtc(renewal.renewsAt * 1000).format('D MMMM YYYY'),
                      price: planPrice(currentTier, period),
                      period:
                        period === 'YEARLY'
                          ? t('plan_a_year', 'a year')
                          : t('plan_a_month', 'a month'),
                    }
                  )
                : t(
                    'plan_next_payment',
                    'Your next payment is on {{date}}.',
                    { date: fromUtc(renewal.renewsAt * 1000).format('D MMMM YYYY') }
                  )}
            </div>
            {renewal?.unpaid && (
              <div role="alert" className="mt-[8px] text-[14px] font-[600] text-[#c4281c] dark:text-[#ff8a80]">
                {t(
                  'plan_unpaid',
                  'Your last payment did not go through. Update your card to keep your plan.'
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col gap-[20px]">
            <PagesUsed total={subscription.totalChannels} />
            <div className="flex flex-wrap gap-[10px] mobile:flex-col">
              <Button secondary={true} className="!h-[44px]" onClick={updatePayment}>
                {t('plan_update_card', 'Update card')}
              </Button>
              {!!subscription.cancelAt && (
                <Button
                  className="!h-[44px]"
                  loading={loading}
                  onClick={moveToCheckout('FREE', true)}
                >
                  {t('plan_keep', 'Keep this plan')}
                </Button>
              )}
              {user?.isTrailing && !subscription.cancelAt && (
                <Button secondary={true} className="!h-[44px]" onClick={finishTrialNow}>
                  {t('finish_trial_charge_me_now', 'End trial and pay now')}
                </Button>
              )}
              {isGeneral && !subscription.cancelAt && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setClicked('CANCEL');
                    moveToCheckout('FREE')();
                  }}
                  className="h-[44px] px-[14px] rounded-[10px] text-[14px] font-[600] text-[#c4281c] dark:text-[#ff8a80] hover:bg-boxHover transition-colors disabled:opacity-50"
                >
                  {t('plan_cancel', 'Cancel plan')}
                </button>
              )}
            </div>
          </div>
        </Panel>
      )}
      <div className="flex items-center gap-[16px] mobile:flex-col mobile:items-stretch">
        <h2 className="flex-1 text-[18px] font-[700]">
          {subscription
            ? t('plan_change', 'Change your plan')
            : t('plan_choose', 'Choose your plan')}
        </h2>
        <PeriodSwitch
          value={shownPeriod}
          onChange={(value) =>
            setMonthlyOrYearly(value === 'YEARLY' ? 'on' : 'off')
          }
        />
      </div>
      <div className="grid grid-cols-3 mobile:grid-cols-1 rounded-[14px] border border-newTableBorder overflow-hidden divide-x mobile:divide-x-0 mobile:divide-y rtl:divide-x-reverse divide-newTableBorder">
        {tiers.map((name) => {
          const action = planAction(name);
          return (
            <PlanColumn
              key={name}
              tier={name}
              period={shownPeriod}
              current={currentPackage === name}
              action={{
                ...action,
                onClick: () => {
                  setClicked(name);
                  action.onClick?.();
                },
              }}
              loading={loading && clicked === name}
              disabled={!!action.disabled || loading}
              note={
                !!subscription &&
                currentPackage !== name && (
                  <Prorate
                    period={shownPeriod}
                    pack={name as 'STANDARD' | 'PRO'}
                  />
                )
              }
            />
          );
        })}
      </div>
      {!!subscription?.id && <BillingHistory />}
      <FAQComponent />
    </div>
  );
};
