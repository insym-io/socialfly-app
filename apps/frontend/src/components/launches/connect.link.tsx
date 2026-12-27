'use client';

import { FC, ReactNode, useCallback, useState } from 'react';
import useSWR from 'swr';
import { HttpStatusCode } from 'axios';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { PlatformIcon } from '@gitroom/frontend/components/ui/platform.icon.component';
import { MessagePage } from '@gitroom/frontend/components/ui/empty.state';
import { Button } from '@gitroom/react/form/button';
import Spinner from '@gitroom/frontend/components/layout/loading';

interface ConnectLinkDetails {
  identifier: string;
  name: string;
  redirectTo?: string;
}

const useConnectLink = (token: string) => {
  const fetch = useFetch();
  const load = useCallback(async (): Promise<ConnectLinkDetails> => {
    const response = await fetch(`/integrations/public/connect/${token}`);
    if (!response.ok) {
      throw new Error('Connection link not found');
    }
    return response.json();
  }, [token]);
  return useSWR(`connect-link-${token}`, load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    shouldRetryOnError: false,
  });
};

// The pages people reach from a link or on the way back from a platform: the
// logo where MessagePage has it, and one panel
export const LinkPage: FC<{ children: ReactNode }> = ({ children }) => (
  <div className="min-h-dvh w-full min-w-0 flex flex-col bg-newBgColor text-newTextColor">
    <a
      href="/"
      className="self-start m-[20px] flex items-center gap-[10px] text-[18px] font-[700]"
    >
      <img
        src="/brand.svg"
        width="36"
        height="36"
        alt=""
        className="rounded-[10px]"
      />
      SocialFLy
    </a>
    <div className="m-auto w-full max-w-[540px] px-[20px] pb-[56px] mobile:px-[16px]">
      <div className="rounded-[20px] border border-newTableBorder bg-newBgColorInner p-[32px] mobile:p-[20px] flex flex-col gap-[24px]">
        {children}
      </div>
    </div>
  </div>
);

export const LoadingPage: FC<{ title: string; text?: ReactNode }> = ({
  title,
  text,
}) => (
  <div role="status" className="w-full min-w-0">
    <MessagePage title={title} text={text}>
      <div aria-hidden="true" className="flex justify-center text-textItemBlur">
        <Spinner width={32} height={32} color="currentColor" />
      </div>
    </MessagePage>
  </div>
);

export const Row: FC<{ icon: ReactNode; children: ReactNode }> = ({
  icon,
  children,
}) => (
  <li className="flex gap-[12px] items-start text-[15px] leading-[1.5]">
    <svg
      aria-hidden="true"
      className="w-[20px] h-[20px] shrink-0 mt-[1px] text-textItemBlur"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon}
    </svg>
    <div className="flex-1 min-w-0 [overflow-wrap:anywhere]">{children}</div>
  </li>
);

export const ConnectLink: FC<{ token: string }> = ({ token }) => {
  const t = useT();
  const fetch = useFetch();
  const { data, error, isLoading, mutate } = useConnectLink(token);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [failedMessage, setFailedMessage] = useState('');

  const connect = useCallback(async () => {
    setSubmitting(true);
    setFailed(false);
    setFailedMessage('');
    try {
      const response = await fetch(`/integrations/public/connect/${token}`, {
        method: 'POST',
      });
      const { url, message } = await response.json();
      if (!response.ok || !url) {
        // a refused connection says why (e.g. the plan has no channels left)
        if (response.status === HttpStatusCode.BadRequest) {
          setFailedMessage(message);
        }
        throw new Error('Could not connect to the platform');
      }
      window.location.href = url;
    } catch {
      setFailed(true);
      setSubmitting(false);
      // an expired link shows the expired screen instead
      mutate();
    }
  }, [token]);

  if (isLoading) {
    return <LoadingPage title={t('link_opening', 'Opening your link')} />;
  }

  if (error || !data) {
    return (
      <div role="alert" className="w-full min-w-0">
        <MessagePage
          title={t('connect_link_expired', 'This link is no longer valid')}
          text={t(
            'link_expired_ask_again',
            'A connection link works for one hour. Ask the person who sent it for a new one.'
          )}
        />
      </div>
    );
  }

  // i18next escapes interpolated values for HTML, React already does
  const values = {
    platform: data.name,
    // where the person signs in: Facebook, not the Facebook Page
    website: data.identifier === 'facebook' ? 'Facebook' : data.name,
    site: data.redirectTo,
    interpolation: { escapeValue: false },
  };

  return (
    <LinkPage>
      <div className="flex items-center justify-center gap-[14px]">
        <img
          src="/brand.svg"
          width="64"
          height="64"
          alt=""
          className="rounded-[14px]"
        />
        <svg
          aria-hidden="true"
          className="w-[20px] h-[20px] text-textItemBlur"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 17H7a5 5 0 010-10h2" />
          <path d="M15 7h2a5 5 0 010 10h-2" />
          <path d="M8 12h8" />
        </svg>
        <div className="w-[64px] h-[64px] rounded-[14px] border border-newTableBorder flex items-center justify-center">
          <PlatformIcon
            identifier={data.identifier}
            size={40}
            iconClassName="w-[40px] h-[40px] rounded-[10px]"
            channel=""
          />
        </div>
      </div>

      <h1 className="text-[24px] mobile:text-[22px] leading-[1.25] font-[700] tracking-[-0.01em] text-center text-balance">
        {t(
          'link_connect_title',
          'Connect your {{platform}} to SocialFLy',
          values
        )}
      </h1>

      <ul className="flex flex-col gap-[14px]">
        <Row
          icon={<path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />}
        >
          {t(
            'link_connect_trust',
            'Continue only if you know and trust the person who sent you this link.'
          )}
        </Row>
        <Row icon={<path d="M13 3L5 13.5h6L10 21l8-10.5h-6L13 3z" />}>
          {t(
            'link_connect_publish',
            'They will be able to schedule and publish posts on your {{platform}} through SocialFLy.',
            values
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
            'link_connect_workspace',
            'Your account is added to their SocialFLy workspace and managed from there.'
          )}
        </Row>
        {!!data.redirectTo && (
          <Row
            icon={
              <>
                <path d="M14 5h5v5" />
                <path d="M19 5l-8 8" />
                <path d="M11 6H6a1 1 0 00-1 1v11a1 1 0 001 1h11a1 1 0 001-1v-5" />
              </>
            }
          >
            {t(
              'link_connect_redirect',
              'When you are done, you go to {{site}}, a website outside SocialFLy.',
              values
            )}
          </Row>
        )}
      </ul>

      <div className="flex flex-col gap-[12px]">
        {failed && (
          <div
            role="alert"
            className="text-[14px] leading-[1.5] text-center text-[#c4281c] dark:text-[#ff8a80]"
          >
            {failedMessage ||
              t(
                'link_connect_failed',
                'We could not open {{website}}. Try again in a moment.',
                values
              )}
          </div>
        )}
        <Button
          onClick={connect}
          disabled={submitting}
          className="w-full !h-[48px]"
        >
          {submitting
            ? t('link_connect_opening', 'Opening {{website}}...', values)
            : t('link_connect_continue', 'Continue to {{website}}', values)}
        </Button>
        <p className="text-[14px] leading-[1.5] text-textItemBlur text-center text-balance">
          {t(
            'link_connect_next',
            'Next, you sign in to {{website}} and approve the access. Not what you expected? Close this page and nothing is connected.',
            values
          )}
        </p>
      </div>
    </LinkPage>
  );
};
