'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useFireEvents } from '@gitroom/helpers/utils/use.fire.events';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

const key = 'connect-return';

// the screen that gets the answer of a connection: the one it started from
export const connectReturn = () => {
  try {
    return sessionStorage.getItem(key) || '/launches';
  } catch {
    return '/launches';
  }
};

// Shows the answer of a connection that came back to this screen, and closes
// the window when it was opened by another one
export const useConnectResult = (screen: '/launches' | '/pages') => {
  const search = useSearchParams();
  const toast = useToaster();
  const fireEvents = useFireEvents();
  const t = useT();

  useEffect(() => {
    try {
      sessionStorage.setItem(key, screen);
    } catch {
      // it then comes back to the calendar
    }
    const msg = search.get('msg');
    if (msg) {
      toast.show(msg, 'success');
      window.opener?.postMessage({ msg, success: false }, '*');
    }
    if (search.get('added')) {
      fireEvents('channel_added');
      window.opener?.postMessage(
        { msg: t('channel_added', 'Channel added'), success: true },
        '*'
      );
    }
    if (window.opener) {
      window.close();
    }
  }, []);
};
