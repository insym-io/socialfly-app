import React, { FC, useCallback, useEffect, useState } from 'react';
import { LoadingComponent } from '@gitroom/frontend/components/layout/loading';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { timer } from '@gitroom/helpers/utils/timer';
import { Button } from '@gitroom/react/form/button';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { usePaymentAction } from '@gitroom/frontend/components/billing/use.payment.action';

export const FinishTrial: FC<{ close: () => void }> = (props) => {
  const [finished, setFinished] = useState(false);
  const [failed, setFailed] = useState(false);
  const fetch = useFetch();
  const toaster = useToaster();
  const t = useT();
  const paymentAction = usePaymentAction();

  const finishSubscription = useCallback(async () => {
    setFailed(false);
    const { finish, requiresAction, clientSecret } = await (
      await fetch('/billing/finish-trial', {
        method: 'POST',
      })
    ).json();
    if (requiresAction) {
      const { error } = await paymentAction(clientSecret);
      if (error) {
        toaster.show(error, 'warning');
        setFailed(true);
        return;
      }
    } else if (!finish) {
      toaster.show(
        t('finish_trial_failed', 'We could not finish your trial'),
        'warning'
      );
      setFailed(true);
      return;
    }
    checkFinished();
  }, []);

  const checkFinished = useCallback(async () => {
    const {finished} = await (await fetch('/billing/is-trial-finished')).json();
    if (!finished) {
      await timer(2000);
      return checkFinished();
    }

    setFailed(false);
    setFinished(true);
  }, []);

  useEffect(() => {
    finishSubscription();
  }, []);

  const close = () => (window.opener ? window.close() : props.close());

  return (
    <div className="fixed inset-0 z-[300] p-[16px] flex items-center justify-center bg-black/50 text-newTextColor">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-trial-title"
        className="w-full max-w-[440px] p-[24px] rounded-[20px] bg-newBgColorInner border border-newTableBorder"
      >
        <h2 id="finish-trial-title" className="text-[20px] font-[700]">
          {finished
            ? t('finish_trial_done', 'Your plan has started')
            : failed
            ? t('finish_trial_not_paid', 'The payment did not go through')
            : t('finish_trial_working', 'Taking your first payment')}
        </h2>
        <p
          aria-live="polite"
          className="mt-[8px] text-[15px] leading-[1.5] text-textItemBlur"
        >
          {finished
            ? t(
                'finish_trial_done_text',
                'Your first payment was made. The invoice is in Billing.'
              )
            : failed
            ? t(
                'finish_trial_failed_text',
                'Your trial goes on as before. Try again, or update your card in Billing.'
              )
            : t(
                'finish_trial_working_text',
                'This can take a few seconds. Keep this window open.'
              )}
        </p>
        <div className="mt-[24px] flex gap-[10px]">
          {!finished && !failed && (
            <LoadingComponent height={44} width={44} />
          )}
          {!finished && failed && (
            <Button className="flex-1 !h-[44px]" onClick={finishSubscription}>
              {t('try_again', 'Try again')}
            </Button>
          )}
          {(finished || failed) && (
            <Button
              className="flex-1 !h-[44px]"
              secondary={!finished}
              onClick={close}
            >
              {t('close', 'Close')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
