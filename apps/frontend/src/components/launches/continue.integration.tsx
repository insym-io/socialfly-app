'use client';

import { FC, useCallback, useEffect, useMemo, useState } from 'react';
import { HttpStatusCode } from 'axios';
import { useRouter } from 'next/navigation';
import { Redirect } from '@gitroom/frontend/components/layout/redirect';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { continueProviderList } from '@gitroom/frontend/components/new-launch/providers/continue-provider/list';
import { IntegrationContext } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { newDayjs } from '@gitroom/frontend/components/layout/set.timezone';
import { connectReturn } from '@gitroom/frontend/components/launches/helpers/use.connect.result';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { ToolTip } from '@gitroom/frontend/components/layout/top.tip';
import {
  LinkPage,
  LoadingPage,
  Row,
} from '@gitroom/frontend/components/launches/connect.link';
import { MessagePage } from '@gitroom/frontend/components/ui/empty.state';
import { Button } from '@gitroom/react/form/button';
import useSWR from 'swr';

interface TwoStepState {
  integrationId: string;
  onboarding: boolean;
  pages: any[];
  returnURL?: string;
  multiAdd?: boolean;
  maxNew?: number;
}

interface SuccessState {
  // only some of the chosen pages were added
  partial?: { added: number; total: number; reason: string };
}

// This browser did not ask for the connection: where the channel goes
interface ConfirmState {
  platform: string;
  workspace: string;
}

const failedReturnURL = (returnURL: string, provider: string, msg: string) =>
  `${returnURL}${
    returnURL.includes('?') ? '&' : '?'
  }failed=${provider}&msg=${encodeURIComponent(msg)}`;

const useSelf = (logged: boolean) => {
  const fetch = useFetch();
  return useSWR(logged ? '/user/self' : null, async (path: string) =>
    (await fetch(path)).json()
  );
};

const useChannelList = (logged: boolean) => {
  const fetch = useFetch();
  return useSWR(
    logged ? '/integrations/list' : null,
    async (path: string) => (await (await fetch(path)).json()).integrations
  );
};

export const ContinueIntegration: FC<{
  provider: string;
  searchParams: any;
  logged: boolean;
}> = (props) => {
  const { provider, searchParams, logged } = props;
  const { push } = useRouter();
  const t = useT();
  const fetch = useFetch();
  const { extensionId, backendUrl } = useVariables();
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usedInTrial, setUsedInTrial] = useState(false);
  const [errorReturnURL, setErrorReturnURL] = useState<string | null>(null);
  const [twoStepState, setTwoStepState] = useState<TwoStepState | null>(null);
  const [successState, setSuccessState] = useState<SuccessState | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { data: self } = useSelf(logged);
  // loaded once the login's row exists, to tell it is in this workspace
  const { data: channels } = useChannelList(logged && !!twoStepState);

  // Helper to handle navigation - redirects if logged or returnURL exists, otherwise shows inline
  const navigateOrShow = useCallback(
    (path: string, returnURL: string | undefined, showInline: () => void) => {
      if (returnURL) {
        // If returnURL exists, always redirect to it with the path params
        const params = path.includes('?') ? path.split('?')[1] : '';
        // a returnURL of the public API may carry its own query string
        const separator = returnURL.includes('?') ? '&' : '?';
        push(params ? `${returnURL}${separator}${params}` : returnURL);
      } else if (logged) {
        // If logged in without returnURL, use normal navigation
        push(path);
      } else {
        // If not logged in without returnURL, show the result inline
        showInline();
      }
    },
    [logged, push]
  );
  const modifiedParams = useMemo(() => {
    if (provider === 'mewe') {
      return {
        state: searchParams.state || '',
        code: searchParams.loginRequestToken || '',
        refresh: searchParams.refresh || '',
      };
    }
    if (provider === 'x') {
      return {
        // a sign-in cancelled on X comes back with only `denied`, the oauth_token
        state:
          searchParams.oauth_token ||
          searchParams.denied ||
          searchParams.state ||
          '',
        code: searchParams.oauth_verifier || searchParams.code || '',
        refresh: searchParams.refresh || '',
      };
    }

    if (provider === 'tiktok-business') {
      // The TikTok Business API redirects back with `auth_code` instead of `code`
      return {
        state: searchParams.state || '',
        code: searchParams.auth_code || searchParams.code || '',
        refresh: searchParams.refresh || '',
      };
    }

    if (provider === 'vk') {
      return {
        ...searchParams,
        state: searchParams.state || '',
        code: searchParams.code + '&&&&' + searchParams.device_id,
      };
    }

    if (provider === 'mewe') {
      const hash =
        typeof window !== 'undefined' ? window.location.hash.substring(1) : '';
      const hashParams = new URLSearchParams(hash);
      return {
        state: hashParams.get('state') || searchParams.state || '',
        code: hashParams.get('loginRequestToken') || '',
        refresh: searchParams.refresh || '',
      };
    }

    // A sign-in cancelled or denied on the platform comes back without a code
    return { ...searchParams, code: searchParams.code || '' };
  }, []);

  const connect = useCallback((confirmed: boolean) => {
    (async () => {
      const timezone = String(newDayjs().utcOffset());

      // Try public endpoint first (handles both public and fallback scenarios)
      let data = await fetch(`/integrations/social-connect/${provider}`, {
        method: 'POST',
        // after the page's parameters: only the button below confirms
        body: JSON.stringify({ ...modifiedParams, timezone, confirmed }),
      });

      // If public endpoint fails with specific errors, try authenticated endpoint
      if (data.status === HttpStatusCode.BadRequest) {
        const errorData = await data.json().catch(() => ({}));
        // "Invalid connection type" means this wasn't started as a public flow
        if (
          errorData.message?.includes('Invalid connection type') ||
          errorData.message?.includes('Invalid or expired state')
        ) {
          data = await fetch(`/integrations/social-connect/${provider}`, {
            method: 'POST',
            // after the page's parameters: only the button below confirms
            body: JSON.stringify({ ...modifiedParams, timezone, confirmed }),
          });
        }
      }

      if (data.status === HttpStatusCode.PreconditionRequired) {
        const { confirm } = await data.json().catch(() => ({}));
        setConfirmState({
          platform: confirm?.platform || provider,
          workspace: confirm?.workspace || '',
        });
        return;
      }

      if (data.status === HttpStatusCode.PreconditionFailed) {
        const { returnURL } = await data.json().catch(() => ({}));
        navigateOrShow(
          `/launches?precondition=true`,
          returnURL,
          () => {
            setUsedInTrial(true);
            setError(true);
          }
        );
        return;
      }

      if (data.status === HttpStatusCode.NotAcceptable) {
        const { msg, returnURL } = await data.json();
        navigateOrShow(`${connectReturn()}?msg=${msg}`, returnURL, () => {
          setErrorMessage(msg);
          setError(true);
        });
        return;
      }

      if (
        data.status !== HttpStatusCode.Ok &&
        data.status !== HttpStatusCode.Created
      ) {
        const errorData = await data.json().catch(() => ({}));
        const message =
          errorData.message || errorData.msg || 'Could not add provider';
        setErrorMessage(errorData.message || errorData.msg || null);
        if (errorData.returnURL) {
          setErrorReturnURL(
            failedReturnURL(errorData.returnURL, provider, message)
          );
        }
        setError(true);
        return;
      }

      const {
        inBetweenSteps,
        id,
        onboarding: resOnboarding,
        pages,
        returnURL,
        extensionToken,
        multiAdd,
        maxNew,
      } = await data.json();
      const onboarding = resOnboarding || searchParams.onboarding === 'true';

      // Store refresh token in extension for background cookie refresh
      if (
        extensionToken &&
        extensionId &&
        typeof chrome !== 'undefined' &&
        chrome?.runtime?.sendMessage
      ) {
        try {
          chrome.runtime.sendMessage(
            extensionId,
            {
              type: 'STORE_REFRESH_TOKEN',
              provider,
              integrationId: id,
              jwt: extensionToken,
              backendUrl,
            },
            () => {
              if (chrome.runtime.lastError) {
                return;
              }
            }
          );
        } catch {
          // Silently ignore — extension may not be available
        }
      }

      // If it's a two-step provider, show the selection UI inline
      if (inBetweenSteps && !searchParams.refresh) {
        setTwoStepState({
          integrationId: id,
          onboarding,
          pages: pages || [],
          returnURL,
          multiAdd,
          maxNew,
        });
        return;
      }

      navigateOrShow(
        `${
          onboarding ? '/launches' : connectReturn()
        }?added=${provider}&msg=Channel Updated${
          onboarding ? '&onboarding=true' : ''
        }`,
        returnURL,
        () => setSuccessState({})
      );
    })().catch(() => setError(true)); // no answer: never leave the loader on
  }, []);

  useEffect(() => {
    connect(false);
  }, []);

  const onSave = useCallback(
    async (data: any) => {
      if (!twoStepState) return;

      setIsSaving(true);

      try {
        // Use public or authenticated endpoint based on the flow
        const endpoint = logged
          ? `/integrations/provider/${twoStepState.integrationId}/connect`
          : `/integrations/public/provider/${twoStepState.integrationId}/connect`;

        const body = JSON.stringify(
          data?.pages
            ? {
                ...modifiedParams,
                pages: data.pages.map((page: any) => ({
                  ...modifiedParams,
                  ...page,
                })),
              }
            : { ...modifiedParams, ...data }
        );
        let response = await fetch(endpoint, {
          method: 'POST',
          body,
        });

        // Logged into another organization than the one the channel is added
        // to (a connect link or an invite link): save it by the connection state
        if (logged && response.status === HttpStatusCode.NotFound) {
          response = await fetch(
            `/integrations/public/provider/${twoStepState.integrationId}/connect`,
            {
              method: 'POST',
              body,
            }
          );
        }

        if (
          response.status !== HttpStatusCode.Ok &&
          response.status !== HttpStatusCode.Created
        ) {
          const errorData = await response.json().catch(() => ({}));
          const message =
            errorData.message || 'Failed to save channel configuration';
          setErrorMessage(errorData.message || null);
          if (twoStepState.returnURL) {
            setErrorReturnURL(
              failedReturnURL(twoStepState.returnURL, provider, message)
            );
          }
          setError(true);
          return;
        }

        const { failed } = data?.pages
          ? await response.json().catch(() => ({}))
          : { failed: [] };
        if (failed?.length && failed.length >= data.pages.length) {
          setErrorMessage(failed[0].error);
          if (twoStepState.returnURL) {
            setErrorReturnURL(
              failedReturnURL(twoStepState.returnURL, provider, failed[0].error)
            );
          }
          setError(true);
          return;
        }
        navigateOrShow(
          `${
            twoStepState.onboarding ? '/launches' : connectReturn()
          }?added=${provider}&msg=${
            failed?.length
              ? encodeURIComponent(
                  `${data.pages.length - failed.length} of ${
                    data.pages.length
                  } channels added, ${failed[0].error}`
                )
              : 'Channel Added'
          }${
            twoStepState.onboarding ? '&onboarding=true' : ''
          }`,
          twoStepState.returnURL,
          () =>
            setSuccessState(
              failed?.length
                ? {
                    partial: {
                      added: data.pages.length - failed.length,
                      total: data.pages.length,
                      reason: failed[0].error,
                    },
                  }
                : {}
            )
        );
      } finally {
        setIsSaving(false);
      }
    },
    [twoStepState, fetch, modifiedParams, provider, navigateOrShow]
  );

  // Several pages when the provider supports it, in the app and through
  // connect links alike: the login's answer marks the pages that are already
  // channels and caps the new ones
  const multiple = useMemo(() => {
    if (
      !twoStepState?.multiAdd ||
      !continueProviderList[provider as keyof typeof continueProviderList]
        ?.multiple
    ) {
      return undefined;
    }
    return {
      maxNew: twoStepState.maxNew,
      connectedIds: twoStepState.pages
        .filter((page: any) => page.connected)
        .map((page: any) => String(page.id)),
    };
  }, [twoStepState, provider]);

  // The plan's quota line only for a signed-in person adding to their own
  // workspace, never through a connect link
  const channelQuota = useMemo(() => {
    if (
      !multiple ||
      !self?.totalChannels ||
      !Array.isArray(channels) ||
      !channels.some((p: any) => p.id === twoStepState?.integrationId)
    ) {
      return undefined;
    }
    return {
      used: channels.filter((p: any) => !p.refreshNeeded).length - 1,
      total: self.totalChannels,
    };
  }, [multiple, self, channels, twoStepState]);

  const Provider = useMemo(() => {
    return (
      continueProviderList[provider as keyof typeof continueProviderList] ||
      null
    );
  }, [provider]);

  const providerDisplayName = useMemo(() => {
    const names: Record<string, string> = {
      facebook: 'Facebook',
      instagram: 'Instagram',
      'linkedin-page': 'LinkedIn',
      youtube: 'YouTube',
      gmb: 'Google Business',
      tumblr: 'Tumblr',
      'tiktok-business': 'TikTok Business',
    };
    return names[provider] || provider;
  }, [provider]);
  const providerValues = {
    provider: providerDisplayName,
    interpolation: { escapeValue: false },
  };

  // Success state for non-logged users without returnURL
  if (successState) {
    const { partial } = successState;
    return (
      <div role="status" className="w-full min-w-0">
        <MessagePage
          title={
            partial
              ? t('link_partly_connected', 'Not everything was connected')
              : t('link_connected', 'Your account is connected')
          }
          text={
            partial ? (
              <span className="[overflow-wrap:anywhere]">
                {t(
                  'link_partly_connected_text',
                  '{{added}} of {{total}} were connected. The others were refused: {{reason}}',
                  { ...partial, interpolation: { escapeValue: false } }
                )}
              </span>
            ) : (
              t(
                'link_connected_text',
                'There is nothing else to do. You can close this page.'
              )
            )
          }
        />
      </div>
    );
  }

  // The platform sent back a browser that did not ask for the connection
  if (confirmState) {
    const values = {
      platform: confirmState.platform,
      workspace: confirmState.workspace,
      interpolation: { escapeValue: false },
    };
    return (
      <LinkPage>
        <h1 className="text-[24px] mobile:text-[22px] leading-[1.25] font-[700] tracking-[-0.01em] text-center text-balance [overflow-wrap:anywhere]">
          {t(
            'connect_confirm_title',
            'Connect your {{platform}} to the SocialFLy workspace "{{workspace}}"?',
            values
          )}
        </h1>
        <ul className="flex flex-col gap-[14px]">
          <Row
            icon={
              <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
            }
          >
            {t(
              'link_confirm_trust',
              'Continue only if you started this yourself, or you trust the person who sent you the link.'
            )}
          </Row>
          <Row
            icon={
              <>
                <rect x="4" y="4" width="16" height="6" rx="1.5" />
                <rect x="4" y="14" width="16" height="6" rx="1.5" />
                <path d="M8 7h.01M8 17h.01" />
              </>
            }
          >
            {t(
              'link_confirm_workspace',
              'Everyone who manages "{{workspace}}" will be able to schedule and publish posts on your {{platform}}.',
              values
            )}
          </Row>
        </ul>
        <div className="flex flex-col gap-[12px]">
          <Button
            onClick={() => {
              setConfirmState(null);
              connect(true);
            }}
            className="w-full !h-[48px]"
          >
            {t('connect_confirm_continue', 'Yes, connect my account')}
          </Button>
          <p className="text-[14px] leading-[1.5] text-textItemBlur text-center text-balance">
            {t(
              'connect_link_close',
              'Not what you expected? Close this page and nothing will be connected.'
            )}
          </p>
        </div>
      </LinkPage>
    );
  }

  if (error) {
    return (
      <div role="alert" className="w-full min-w-0">
        <MessagePage
          title={t('link_not_connected', 'Your account was not connected')}
          text={
            <div className="flex flex-col gap-[8px] [overflow-wrap:anywhere]">
              <p>
                {usedInTrial
                  ? t(
                      'link_used_in_trial',
                      'It was connected to another SocialFLy workspace before, so it cannot be added during a free trial. Tell the person who sent you the link.'
                    )
                  : errorMessage ||
                    t(
                      'link_no_answer',
                      'Something went wrong on the way. Start the connection again.'
                    )}
              </p>
              {!!errorReturnURL && (
                <p>
                  {t(
                    'link_taking_you_back',
                    'We are taking you back in a few seconds.'
                  )}
                </p>
              )}
            </div>
          }
        >
          {errorReturnURL ? (
            <Button
              onClick={() => push(errorReturnURL)}
              className="w-full !h-[48px]"
            >
              {t('link_go_back_now', 'Go back now')}
            </Button>
          ) : (
            logged && (
              <a
                href="/launches"
                className="w-full h-[48px] px-[20px] rounded-[10px] bg-btnPrimary hover:brightness-110 text-white text-[14px] font-[600] flex items-center justify-center"
              >
                {t('link_go_to_calendar', 'Go to the calendar')}
              </a>
            )
          )}
        </MessagePage>
        {/* someone signed in stays, to have time to read why it failed */}
        {!!errorReturnURL && <Redirect url={errorReturnURL} delay={3000} />}
      </div>
    );
  }

  // Show the two-step selection UI
  if (twoStepState && Provider) {
    return (
      <LinkPage>
        <ToolTip />
        <div className="flex flex-col gap-[8px]">
          <h1 className="text-[24px] mobile:text-[22px] leading-[1.25] font-[700] tracking-[-0.01em] text-balance">
            {provider === 'facebook'
              ? multiple
                ? t('link_choose_pages', 'Choose the Pages to connect')
                : t('link_choose_page', 'Choose the Page to connect')
              : multiple
              ? t(
                  'link_choose_accounts',
                  'Choose the {{provider}} accounts to connect',
                  providerValues
                )
              : t(
                  'link_choose_account',
                  'Choose the {{provider}} account to connect',
                  providerValues
                )}
          </h1>
          <p className="text-[15px] leading-[1.5] text-textItemBlur">
            {t(
              'link_choose_text',
              'SocialFLy will be able to publish only where you choose.'
            )}
          </p>
        </div>

        <IntegrationContext.Provider
          value={{
            date: newDayjs(),
            value: [],
            allIntegrations: [],
            integration: {
              editor: 'normal',
              additionalSettings: '',
              display: '',
              time: [{ time: 0 }],
              id: twoStepState.integrationId,
              type: '',
              name: '',
              picture: '',
              inBetweenSteps: true,
              changeNickName: false,
              changeProfilePicture: false,
              identifier: provider,
            },
          }}
        >
          <Provider
            onSave={onSave}
            existingId={[]}
            initialData={twoStepState.pages}
            isSaving={isSaving}
            allowMultiple={!!multiple}
            maxNew={multiple?.maxNew}
            connectedIds={multiple?.connectedIds}
            channelQuota={channelQuota}
            onBack={
              logged || twoStepState.returnURL
                ? () =>
                    navigateOrShow(
                      twoStepState.returnURL
                        ? `/launches?failed=${provider}&msg=Channel setup cancelled`
                        : connectReturn(),
                      twoStepState.returnURL,
                      // onBack is only given when there is somewhere to go
                      () => undefined
                    )
                : undefined
            }
          />
        </IntegrationContext.Provider>
      </LinkPage>
    );
  }

  // Loading state
  return (
    <LoadingPage
      title={t('link_connecting', 'Connecting your account')}
      text={t(
        'link_connecting_text',
        'Keep this page open. It takes a few seconds.'
      )}
    />
  );
};
