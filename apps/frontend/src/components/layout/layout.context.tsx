'use client';

import { ReactNode, useCallback } from 'react';
import { FetchWrapperComponent } from '@gitroom/helpers/utils/custom.fetch';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { useDecisionModal } from '@gitroom/frontend/components/layout/new-modal';
import { useReturnUrl } from '@gitroom/frontend/app/(app)/auth/return.url.component';
import i18next from '@gitroom/react/translation/i18next';
import { useVariables } from '@gitroom/react/helpers/variable.context';
export default function LayoutContext(params: { children: ReactNode }) {
  if (params?.children) {
    // eslint-disable-next-line react/no-children-prop
    return <LayoutContextInner children={params.children} />;
  }
  return <></>;
}
export function setCookie(cname: string, cvalue: string, exdays: number) {
  if (typeof document === 'undefined') {
    return;
  }
  const d = new Date();
  d.setTime(d.getTime() + exdays * 24 * 60 * 60 * 1000);
  const expires = 'expires=' + d.toUTCString();
  document.cookie = cname + '=' + cvalue + ';' + expires + ';path=/';
}
function LayoutContextInner(params: { children: ReactNode }) {
  const returnUrl = useReturnUrl();
  const { backendUrl, isGeneral, isSecured } = useVariables();
  const decision = useDecisionModal();
  const afterRequest = useCallback(
    async (url: string, options: RequestInit, response: Response) => {
      if (
        typeof window !== 'undefined' &&
        (window.location.href.includes('/p/') ||
          window.location.pathname.startsWith('/provider/'))
      ) {
        return true;
      }
      const headerAuth =
        response?.headers?.get('auth') || response?.headers?.get('Auth');
      const showOrg =
        response?.headers?.get('showorg') || response?.headers?.get('Showorg');
      const impersonate =
        response?.headers?.get('impersonate') ||
        response?.headers?.get('Impersonate');
      const logout =
        response?.headers?.get('logout') || response?.headers?.get('Logout');
      if (headerAuth) {
        setCookie('auth', headerAuth, 365);
      }
      if (showOrg) {
        setCookie('showorg', showOrg, 365);
      }
      if (impersonate) {
        setCookie('impersonate', impersonate, 365);
      }
      if (logout && !isSecured) {
        setCookie('auth', '', -10);
        setCookie('showorg', '', -10);
        setCookie('impersonate', '', -10);
        window.location.href = '/';
        return true;
      }
      const reloadOrOnboarding =
        response?.headers?.get('reload') ||
        response?.headers?.get('onboarding');
      if (reloadOrOnboarding) {
        const getAndClear = returnUrl.getAndClear();
        if (getAndClear) {
          window.location.href = getAndClear;
          return true;
        }
      }
      if (response?.headers?.get('onboarding')) {
        window.location.href = isGeneral
          ? '/launches?onboarding=true'
          : '/analytics?onboarding=true';
        return true;
      }

      if (response?.headers?.get('reload')) {
        // a stale org or impersonation was refused, the backend can't clear
        // cookies set here
        if (response.status === 403 && !isSecured) {
          setCookie('showorg', '', -10);
          setCookie('impersonate', '', -10);
        }
        window.location.reload();
        return true;
      }

      if (response.status === 401 || response?.headers?.get('logout')) {
        if (!isSecured) {
          setCookie('auth', '', -10);
          setCookie('showorg', '', -10);
          setCookie('impersonate', '', -10);
        }
        window.location.href = '/';
      }
      if (response.status === 406) {
        if (
          await deleteDialog(
            i18next.t(
              'trial_limit_text',
              "This is not part of the trial. If you end the trial now, your plan's first payment is charged today instead of at the end of the trial. Only an admin of the workspace can do this."
            ),
            i18next.t('end_trial_and_pay', 'End trial and pay now'),
            i18next.t('trial_limit_title', 'Not available during the trial'),
            i18next.t('not_now', 'Not now')
          )
        ) {
          window.open('/billing?finishTrial=true', '_blank');
          return false;
        }
        return false;
      }

      if (response.status === 402) {
        const { message, canManageBillingUi } = await response
          .clone()
          .json()
          .catch(() => ({}));
        if (canManageBillingUi === false) {
          await decision.open({
            title: i18next.t(
              'plan_limit_title',
              'Your plan needs to change first'
            ),
            onlyApprove: true,
            approveLabel: i18next.t('ok', 'OK'),
            description: `${message} ${i18next.t(
              'plan_limit_ask_admin',
              'Please ask an admin of your workspace.'
            )}`,
          });
          return true;
        }
        if (
          await deleteDialog(
            message ||
              i18next.t(
                'plan_limit_text',
                'Your current plan does not include this.'
              ),
            i18next.t('go_to_billing', 'Go to billing'),
            i18next.t('plan_limit_title', 'Your plan needs to change first'),
            i18next.t('not_now', 'Not now')
          )
        ) {
          window.open('/billing', '_blank');
          return false;
        }
        return true;
      }
      return true;
    },
    []
  );
  return (
    <FetchWrapperComponent baseUrl={backendUrl} afterRequest={afterRequest}>
      {params?.children || <></>}
    </FetchWrapperComponent>
  );
}
