'use client';

import { FC, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/react/form/button';
import { MessagePage } from '@gitroom/frontend/components/ui/empty.state';
import {
  LinkPage,
  LoadingPage,
} from '@gitroom/frontend/components/launches/connect.link';
import { consentRedirect } from '@gitroom/frontend/components/oauth/self.hosted.component';
import useSWR from 'swr';

const useCurrentUser = (logged: boolean) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return await (await fetch('/user/self')).json();
  }, []);
  return useSWR(logged ? '/user/self' : null, load);
};

const useOrganizations = (logged: boolean) => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return await (await fetch('/user/organizations')).json();
  }, []);
  return useSWR(logged ? 'organizations' : null, load);
};

export const OAuthAuthorize: FC<{ logged: boolean }> = ({ logged }) => {
  const searchParams = useSearchParams();
  const fetch = useFetch();
  const t = useT();
  const [appInfo, setAppInfo] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  // sent back to the app: a desktop app opens and leaves this page behind
  const [leaving, setLeaving] = useState(false);

  const clientId = searchParams.get('client_id');
  const responseType = searchParams.get('response_type');
  const state = searchParams.get('state');
  const redirectUri = searchParams.get('redirect_uri');
  const codeChallenge = searchParams.get('code_challenge');
  const codeChallengeMethod = searchParams.get('code_challenge_method');
  const resource = searchParams.get('resource');

  const { data: user } = useCurrentUser(logged);
  const { data: organizations } = useOrganizations(logged);
  const organization = organizations?.find?.(
    (org: { id: string }) => org.id === user?.orgId
  );

  useEffect(() => {
    if (!clientId || !responseType) {
      setError('missing');
      setLoading(false);
      return;
    }
    if (responseType !== 'code') {
      setError('type');
      setLoading(false);
      return;
    }

    const params = new URLSearchParams({
      client_id: clientId,
      response_type: responseType,
      ...(state ? { state } : {}),
      ...(redirectUri ? { redirect_uri: redirectUri } : {}),
      ...(codeChallenge ? { code_challenge: codeChallenge } : {}),
      ...(codeChallengeMethod
        ? { code_challenge_method: codeChallengeMethod }
        : {}),
      ...(resource ? { resource } : {}),
    });

    fetch(`/oauth/authorize?${params}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.statusCode && data.statusCode >= 400) {
          setError(data.message || 'invalid');
        } else {
          setAppInfo(data);
        }
        setLoading(false);
      })
      .catch(() => {
        setError('no_answer');
        setLoading(false);
      });
  }, [
    clientId,
    responseType,
    state,
    redirectUri,
    codeChallenge,
    codeChallengeMethod,
    resource,
  ]);

  const handleAction = useCallback(
    async (action: 'approve' | 'deny') => {
      setSubmitting(true);
      try {
        const result = await (
          await fetch('/oauth/authorize', {
            method: 'POST',
            body: JSON.stringify({
              client_id: clientId,
              state,
              action,
              ...(organization ? { organization_id: organization.id } : {}),
              ...(redirectUri ? { redirect_uri: redirectUri } : {}),
              ...(codeChallenge ? { code_challenge: codeChallenge } : {}),
              ...(codeChallengeMethod
                ? { code_challenge_method: codeChallengeMethod }
                : {}),
            }),
          })
        ).json();

        const redirect = result.redirect && consentRedirect(result.redirect);
        if (redirect) {
          setLeaving(true);
          window.location.href = redirect;
        } else {
          setError(result.message || 'not_saved');
        }
      } catch {
        setError('not_saved');
        setSubmitting(false);
      }
    },
    [
      clientId,
      state,
      redirectUri,
      codeChallenge,
      codeChallengeMethod,
      organization,
    ]
  );

  // Sign in (or sign up) and land back on this same request
  const signIn = useCallback(() => {
    window.location.href = `/auth/login?returnUrl=${encodeURIComponent(
      window.location.href
    )}`;
  }, []);

  if (loading) {
    return <LoadingPage title={t('allow_checking', 'Checking the request')} />;
  }

  if (error) {
    // our own reasons; the server's come as text
    const reasons: Record<string, string> = {
      missing: t(
        'allow_error_missing',
        'The link is incomplete: client_id or response_type is missing. Go back to the app and connect again.'
      ),
      type: t(
        'allow_error_type',
        'The app asked in a way SocialFLy does not support: only response_type=code works. Tell the maker of the app.'
      ),
      invalid: t(
        'allow_error_invalid',
        'The request is not valid. Go back to the app and connect again.'
      ),
      no_answer: t(
        'allow_error_no_answer',
        'SocialFLy did not answer. Check your internet connection and reload the page.'
      ),
      not_saved: t(
        'allow_error_not_saved',
        'Your answer was not saved. Go back to the app and connect again.'
      ),
    };
    return (
      <div role="alert" className="w-full min-w-0">
        <MessagePage
          title={t('allow_error_title', 'The app was not connected')}
          text={
            <span className="[overflow-wrap:anywhere]">
              {reasons[error] || error}
            </span>
          }
        />
      </div>
    );
  }

  if (!appInfo) {
    return null;
  }

  // i18next escapes interpolated values for HTML, React already does
  const values = {
    app: appInfo.app.name,
    interpolation: { escapeValue: false },
  };

  return (
    <LinkPage>
      <div className="flex flex-col items-center text-center">
        {appInfo.app.picture?.path ? (
          <img
            src={appInfo.app.picture.path}
            alt=""
            className="w-[64px] h-[64px] rounded-[14px] object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="w-[64px] h-[64px] rounded-[14px] border border-newTableBorder flex items-center justify-center text-[24px] font-[600] text-textItemBlur"
          >
            {appInfo.app.name?.[0]?.toUpperCase() || '?'}
          </div>
        )}
        <h1 className="mt-[20px] w-full text-[24px] mobile:text-[22px] leading-[1.25] font-[700] tracking-[-0.01em] text-balance [overflow-wrap:anywhere]">
          {t(
            'allow_title',
            '{{app}} wants to use your SocialFLy account',
            values
          )}
        </h1>
        {appInfo.app.description && (
          <p className="mt-[8px] w-full text-[15px] leading-[1.5] text-textItemBlur [overflow-wrap:anywhere]">
            {appInfo.app.description}
          </p>
        )}
      </div>

      <div className="text-[15px] leading-[1.5]">
        <p>{t('allow_it_can', 'If you allow it, the app can:')}</p>
        <ul className="mt-[8px] ps-[20px] list-disc flex flex-col gap-[6px]">
          <li>
            {t('allow_see_channels', 'See your connected Pages and accounts')}
          </li>
          <li>
            {t('allow_make_posts', 'Create and schedule posts in your name')}
          </li>
          <li>{t('allow_read_stats', 'Read the statistics of your posts')}</li>
        </ul>
      </div>

      {logged && (
        <dl className="flex justify-between gap-[16px] rounded-[14px] border border-newTableBorder p-[16px] text-[15px] leading-[1.5]">
          <dt className="text-textItemBlur">
            {t('allow_workspace', 'Workspace')}
          </dt>
          <dd className="min-w-0 text-end font-[600] [overflow-wrap:anywhere]">
            {organization?.name || '...'}
          </dd>
        </dl>
      )}

      <div className="flex flex-col gap-[12px]">
        {logged ? (
          <div className="flex gap-[12px] mobile:flex-col">
            <Button
              onClick={() => handleAction('approve')}
              disabled={submitting || !organization}
              className="flex-1 mobile:flex-none !h-[48px]"
            >
              {t('allow_yes', 'Allow')}
            </Button>
            <Button
              secondary={true}
              onClick={() => handleAction('deny')}
              disabled={submitting}
              className="flex-1 mobile:flex-none !h-[48px]"
            >
              {t('allow_no', 'Do not allow')}
            </Button>
          </div>
        ) : (
          <Button onClick={signIn} className="w-full !h-[48px]">
            {t('sign_in_to_socialfly', 'Sign in to SocialFLy')}
          </Button>
        )}
        <p
          role="status"
          className="text-[14px] leading-[1.5] text-textItemBlur text-center text-balance"
        >
          {leaving
            ? t(
                'allow_leaving',
                'Taking you back to the app. If this page stays open, you can close it.'
              )
            : t(
                'allow_trust',
                'Continue only if you started this yourself in an app you trust.'
              )}
        </p>
      </div>
    </LinkPage>
  );
};
