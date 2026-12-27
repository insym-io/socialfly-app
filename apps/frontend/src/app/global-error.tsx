'use client';
import './global.scss';
import * as Sentry from '@sentry/nextjs';
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { jakartaSans } from '@gitroom/frontend/fonts/plus-jakarta-sans/plus.jakarta.sans.font';
import { MessagePage } from '@gitroom/frontend/components/ui/empty.state';
import { Button } from '@gitroom/react/form/button';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  // no Suspense boundary is left above this page
  const t = useT(undefined, { useSuspense: false });
  const [mode, setMode] = useState('dark');

  useEffect(() => {
    // The variables context is not mounted here (this replaces the root
    // layout), so don't gate on its DSN. Without a client this is a no-op, and
    // beforeSend already opens the report dialog for captured exceptions
    Sentry.captureException(error);
  }, [error]);

  // the root layout, which reads this cookie on the server, is gone too
  useEffect(() => {
    if (/(?:^|;\s*)mode=light(?:;|$)/.test(document.cookie)) {
      setMode('light');
    }
  }, []);

  return (
    <html>
      <head>
        <title>SocialFLy</title>
      </head>
      <body className={clsx(jakartaSans.className, mode)}>
        <main role="alert">
          <MessagePage
            title={t('crash_title', 'This page stopped working')}
            text={t(
              'crash_text',
              'Something went wrong on our side. Reload the page to try again.'
            )}
          >
            <Button
              onClick={() => window.location.reload()}
              className="w-full !h-[48px]"
            >
              {t('crash_reload', 'Reload the page')}
            </Button>
          </MessagePage>
        </main>
      </body>
    </html>
  );
}
