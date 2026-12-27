import React, { FC, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { Button } from '@gitroom/react/form/button';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

export const PreConditionComponentModal: FC = () => {
  const modal = useModals();
  const t = useT();
  return (
    <div className="flex flex-col gap-[24px]">
      <div className="flex flex-col gap-[12px] text-[15px] leading-[1.5] text-textItemBlur">
        <p>
          {t(
            'channel_used_before_text',
            'It was connected to another SocialFLy account before, so it cannot be added during a trial. To connect it now, end the trial: the first payment of your plan is charged today instead of at the end of the trial. Nothing extra is added.'
          )}
        </p>
        <p className="font-[600] text-newTextColor">
          {t(
            'channel_used_before_refund',
            'This payment is final and cannot be refunded.'
          )}
        </p>
        <p>
          {t(
            'channel_used_before_admin',
            'Only an admin of the workspace can end the trial and pay.'
          )}
        </p>
      </div>
      <div className="flex justify-end gap-[10px] mobile:flex-col-reverse">
        <Button
          className="!h-[44px]"
          onClick={modal.closeCurrent}
          secondary={true}
        >
          {t('not_now', 'Not now')}
        </Button>
        <Button
          className="!h-[44px]"
          onClick={() => (window.location.href = '/billing?finishTrial=true')}
        >
          {t('end_trial_and_pay', 'End trial and pay now')}
        </Button>
      </div>
    </div>
  );
};
export const PreConditionComponent: FC = () => {
  const modal = useModals();
  const query = useSearchParams();
  const t = useT();
  useEffect(() => {
    if (query.get('precondition')) {
      modal.openModal({
        title: t(
          'channel_used_before_title',
          'This channel was used in another account'
        ),
        withCloseButton: true,
        size: '520px',
        children: <PreConditionComponentModal />,
      });
    }
  }, []);
  return null;
};
