'use client';

import { FC, useCallback, useEffect, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { Button } from '@gitroom/react/form/button';
import { MessagePage } from '@gitroom/frontend/components/ui/empty.state';
import { useDeleteAccountConfirm } from '@gitroom/frontend/components/settings/delete-account.component';

interface DeletionLink {
  deleted: boolean;
  valid: boolean;
  expires?: string;
  email?: string;
  providerName?: string;
  hasSubscription?: boolean;
  hasAdditionalMembers?: boolean;
}

// Opened from the deletion link email without signing in: the link is the
// proof, and it is checked again on delete
export const DeleteAccountLink: FC<{ token: string; logged: boolean }> = ({
  token,
  logged,
}) => {
  const fetch = useFetch();
  const t = useT();
  const confirmDelete = useDeleteAccountConfirm();
  const [link, setLink] = useState<DeletionLink>();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [state, setState] = useState<
    'loading' | 'confirm' | 'expired' | 'deleted' | 'already_deleted' | 'error'
  >('loading');

  useEffect(() => {
    (async () => {
      const response = await fetch('/public/delete-account-link', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      const data: DeletionLink = response.ok
        ? await response.json()
        : { deleted: false, valid: false };
      setLink(data);
      setState(
        data.deleted ? 'already_deleted' : data.valid ? 'confirm' : 'expired'
      );
    })();
  }, [token]);

  const deleteAccount = useCallback(async () => {
    if (!(await confirmDelete(link))) {
      return;
    }

    setDeleting(true);
    const response = await fetch('/public/delete-account-link/delete', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });

    if (response.status !== 200 && response.status !== 201) {
      const { message } = await response.json().catch(() => ({
        message: '',
      }));
      setDeleting(false);
      setError(message);
      setState('error');
      return;
    }

    setState('deleted');
  }, [token, link]);

  if (state === 'loading') {
    return <LoadingComponent />;
  }

  const methods: Record<string, string> = {
    LOCAL: t('auth_method_local', 'Email and password'),
    GITHUB: t('auth_method_github', 'GitHub'),
    GOOGLE: t('auth_method_google', 'Google'),
    APPLE: t('auth_method_apple', 'Apple'),
    FARCASTER: t('auth_method_farcaster', 'Farcaster'),
    WALLET: t('auth_method_wallet', 'Wallet'),
    GENERIC: t('auth_method_generic', 'Single sign-on'),
  };

  const expiredText = t(
    'deletion_link_expired',
    'This deletion link has expired or is not valid. You can delete your account yourself from Settings in the app, or contact support for a new deletion link.'
  );

  if (state === 'confirm') {
    return (
      <MessagePage
        title={t('delete_account_question', 'Delete your account?')}
        text={
          <div className="flex flex-col gap-[12px]">
            <div className="text-newTextColor font-[600] break-words">
              {t('deletion_link_account', 'Account to delete: {{account}}', {
                account: `${link?.email}${
                  link?.providerName && methods[link.providerName]
                    ? ` (${methods[link.providerName]})`
                    : ''
                }`,
                interpolation: { escapeValue: false },
              })}
            </div>
            <div>
              {t(
                'deletion_link_valid_until',
                'This deletion link is valid until {{date}}. If it has expired, you can delete your account yourself from Settings in the app, or contact support for a new deletion link.',
                {
                  date: new Date(link?.expires!).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }),
                  interpolation: { escapeValue: false },
                }
              )}
            </div>
          </div>
        }
      >
        <Button
          onClick={deleteAccount}
          loading={deleting}
          className="w-full !h-[48px] !bg-[#d02c20] !text-white rounded-[10px]"
        >
          {t('delete_account', 'Delete Account')}
        </Button>
      </MessagePage>
    );
  }

  if (state === 'already_deleted' || state === 'deleted') {
    return (
      <MessagePage
        title={
          state === 'deleted'
            ? t('account_deleted', 'Your account has been deleted.')
            : t(
                'account_already_deleted',
                'This account has already been deleted.'
              )
        }
      />
    );
  }

  return (
    <MessagePage
      title={
        state === 'error'
          ? t('could_not_delete_account', 'Could not delete your account')
          : t('link_expired', 'This link no longer works')
      }
      text={state === 'error' ? error : expiredText}
    >
      <Button
        onClick={() => (window.location.href = logged ? '/' : '/auth/login')}
        className="w-full !h-[48px] rounded-[10px]"
      >
        {logged
          ? t('go_to_dashboard', 'Go to dashboard')
          : t('sign_in', 'Sign In')}
      </Button>
    </MessagePage>
  );
};
