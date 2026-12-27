import React, { useCallback } from 'react';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { useCalendar } from '@gitroom/frontend/components/launches/calendar.context';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { SetSelectionModal } from '@gitroom/frontend/components/launches/calendar';
import { AddEditModal } from '@gitroom/frontend/components/new-launch/add.edit.modal';
import { ModalWrapperComponent } from '@gitroom/frontend/components/new-launch/modal.wrapper.component';

export const NewPost = () => {
  const fetch = useFetch();
  const modal = useModals();
  const {
    integrations: groupPages,
    allIntegrations,
    reloadCalendarView,
    sets,
  } = useCalendar();
  const t = useT();

  const createAPost = useCallback(async () => {
    const date = (
      await (
        await fetch(
          // the posting times of the one Page there is to choose
          groupPages.length === 1
            ? `/posts/find-slot/${groupPages[0].id}`
            : '/posts/find-slot'
        )
      ).json()
    ).date;

    const set: any = !sets.length
      ? undefined
      : await new Promise((resolve) => {
          modal.openModal({
            title: t('set_choose', 'Start from a set'),
            size: '440px',
            closeOnClickOutside: true,
            askClose: false,
            closeOnEscape: true,
            withCloseButton: true,
            onClose: () => resolve('exit'),
            children: (
              <SetSelectionModal
                sets={sets}
                onSelect={(selectedSet) => {
                  resolve(selectedSet);
                  modal.closeAll();
                }}
                onContinueWithoutSet={() => {
                  resolve(undefined);
                  modal.closeAll();
                }}
              />
            ),
          });
        });

    if (set === 'exit') return;
    // a set can hold Pages of another group
    const integrations = set ? allIntegrations : groupPages;

    modal.openModal({
      id: 'add-edit-modal',
      closeOnClickOutside: false,
      removeLayout: true,
      closeOnEscape: false,
      withCloseButton: false,
      askClose: true,
      fullScreen: true,
      classNames: {
        modal: 'w-[100%] max-w-[1400px] text-textColor',
      },
      children: (
        <AddEditModal
          allIntegrations={integrations.map((p) => ({
            ...p,
          }))}
          {...(set?.content ? { set: JSON.parse(set.content) } : {})}
          reopenModal={createAPost}
          mutate={reloadCalendarView}
          integrations={integrations}
          date={fromUtc(date)}
        />
      ),
      size: '80%',
      title: ``,
    });
  }, [groupPages, allIntegrations, sets]);
  return (
    <button
      type="button"
      onClick={createAPost}
      aria-label={t('channel_new_post', 'New post')}
      className="text-white px-[16px] h-[42px] shrink-0 rounded-[10px] bg-btnPrimary hover:brightness-110 transition-[filter] flex justify-center items-center gap-[8px] mobile:fixed mobile:z-[130] mobile:end-[16px] mobile:bottom-[calc(81px+env(safe-area-inset-bottom))] mobile:w-[56px] mobile:h-[56px] mobile:px-0 mobile:rounded-full mobile:shadow-menu"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="21"
        height="20"
        viewBox="0 0 21 20"
        fill="none"
        className="min-w-[21px] min-h-[20px]"
      >
        <path
          d="M10.5001 4.16699V15.8337M4.66675 10.0003H16.3334"
          stroke="white"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="text-[14px] font-[600] whitespace-nowrap mobile:hidden">
        {t('channel_new_post', 'New post')}
      </div>
    </button>
  );
};
