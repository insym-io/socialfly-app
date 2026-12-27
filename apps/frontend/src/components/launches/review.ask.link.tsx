'use client';

import { FC, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/react/form/button';
import { MessagePage } from '@gitroom/frontend/components/ui/empty.state';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';

// Opened by the links of the review ask email. The action is sent from the
// page and not on the link itself: mail scanners open every link of an email
export const ReviewAskLink: FC<{ action: string }> = ({ action }) => {
  const fetch = useFetch();
  const t = useT();
  const search = useSearchParams();
  const run = useRef(false);
  const [sending, setSending] = useState(false);
  const [state, setState] = useState<
    'loading' | 'confirm' | 'done' | 'invalid'
  >(action === 'stop' ? 'confirm' : 'loading');

  const send = useCallback(async () => {
    setSending(true);
    const response = await fetch(`/public/review-ask/${action}`, {
      method: 'POST',
      body: JSON.stringify({
        user: search.get('user') || '',
        sig: search.get('sig') || '',
      }),
    });
    const data = response.ok ? await response.json() : {};
    if (data.url) {
      window.location.href = data.url;
      return;
    }

    setSending(false);
    setState(data.done ? 'done' : 'invalid');
  }, [action, search]);

  useEffect(() => {
    // the review link moves on right away, stopping the asks waits for a click
    if (action !== 'stop' && !run.current) {
      run.current = true;
      send();
    }
  }, []);

  if (state === 'loading') {
    return <LoadingComponent />;
  }

  if (state === 'confirm') {
    return (
      <MessagePage
        title={t('review_ask_stop_title', 'Stop asking me for a review?')}
      >
        <Button
          onClick={send}
          loading={sending}
          className="w-full !h-[48px] rounded-[10px]"
        >
          {t('review_ask_stop_button', "Don't ask me again")}
        </Button>
      </MessagePage>
    );
  }

  return (
    <MessagePage
      title={
        state === 'done'
          ? t(
              'review_ask_stop_done',
              "Done, we won't ask you for a review again."
            )
          : t('review_ask_link_invalid', 'This link is not valid.')
      }
    />
  );
};
