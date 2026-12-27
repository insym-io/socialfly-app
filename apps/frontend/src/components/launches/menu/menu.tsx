'use client';

import React, {
  FC,
  MouseEventHandler,
  ReactNode,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useClickOutside } from '@mantine/hooks';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { TimeTable } from '@gitroom/frontend/components/launches/time.table';
import {
  Integrations,
  useCalendar,
} from '@gitroom/frontend/components/launches/calendar.context';
import { BotPicture } from '@gitroom/frontend/components/launches/bot.picture';
import { CustomerModal } from '@gitroom/frontend/components/launches/customer.modal';
import { Integration } from '@prisma/client';
import { SettingsModal } from '@gitroom/frontend/components/launches/settings.modal';
import { CustomVariables } from '@gitroom/frontend/components/launches/add.provider.component';
import { useRouter } from 'next/navigation';
import { extrasEnabled } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import {
  suggestedFeatures,
  useReconnectSuggested,
} from '@gitroom/frontend/components/launches/reconnect.suggested';
import { AddEditModal } from '@gitroom/frontend/components/new-launch/add.edit.modal';
import { fromUtc } from '@gitroom/frontend/components/layout/set.timezone';
import { ModalWrapperComponent } from '@gitroom/frontend/components/new-launch/modal.wrapper.component';
import copy from 'copy-to-clipboard';
import clsx from 'clsx';
import { Input } from '@gitroom/react/form/input';
import { Button } from '@gitroom/react/form/button';

const RECONNECT =
  'M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5M20 20v-5h-5';
const POWER = 'M12 3v9M6.5 6.5a8 8 0 1 0 11 0';

const RenameChannelModal: FC<{
  name: string;
  id: string;
  close: () => void;
  onSave: () => void;
}> = (props) => {
  const t = useT();
  const { close, name, id, onSave } = props;
  const fetch = useFetch();
  const [channelName, setChannelName] = useState<string>(name);
  const save = useCallback(async () => {
    await fetch(`/integrations/${id}/custom-name`, {
      method: 'PUT',
      body: JSON.stringify({ name: channelName }),
    });
    onSave();
    close();
  }, [channelName, id]);
  return (
    <div>
      <Input
        name="name"
        disableForm={true}
        label={t('channel_name', 'Name')}
        value={channelName}
        onChange={(e) => setChannelName(e.target.value)}
      />
      <Button onClick={save} className="mt-[16px]">
        {t('save', 'Save')}
      </Button>
    </div>
  );
};

export const Menu: FC<{
  canEnable: boolean;
  canDisable: boolean;
  canChangeProfilePicture: boolean;
  canChangeNickName: boolean;
  refreshChannel: (
    integration: Integration & {
      identifier: string;
    }
  ) => () => void;
  id: string;
  mutate: () => void;
  onChange: (shouldReload: boolean) => void;
}> = (props) => {
  const {
    canEnable,
    canDisable,
    id,
    onChange,
    mutate,
    canChangeProfilePicture,
    canChangeNickName,
    refreshChannel,
  } = props;
  const t = useT();

  const fetch = useFetch();
  const router = useRouter();
  const { extensionId } = useVariables();
  const { integrations, reloadCalendarView } = useCalendar();
  const toast = useToaster();
  const modal = useModals();
  const reconnectSuggested = useReconnectSuggested('calendar');
  const [show, setShow] = useState<false | { x: number; y: number }>(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const ref = useClickOutside<HTMLDivElement>(() => {
    setShow(false);
  });
  const showRef = useRef(undefined);

  // Adjust menu position if it would overflow viewport
  useLayoutEffect(() => {
    if (show && menuRef.current) {
      const menuRect = menuRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;
      const padding = 10;

      // Check if menu overflows bottom of viewport
      if (menuRect.bottom > viewportHeight - padding) {
        const newY = Math.max(
          padding,
          viewportHeight - menuRect.height - padding
        );
        // Only update if position actually changed significantly to avoid infinite loop
        if (Math.abs(show.y - newY) > 1) {
          setShow((prev) => (prev ? { ...prev, y: newY } : false));
        }
      }

      // Check if menu overflows right of viewport (small screens)
      if (menuRect.right > viewportWidth - padding) {
        const newX = Math.max(padding, viewportWidth - menuRect.width - padding);
        if (Math.abs(show.x - newX) > 1) {
          setShow((prev) => (prev ? { ...prev, x: newX } : false));
        }
      }
    }
  }, [show]);
  const findIntegration: any = useMemo(() => {
    return integrations.find((integration) => integration.id === id);
  }, [integrations, id]);
  const changeShow: MouseEventHandler<HTMLButtonElement> = useCallback(
    (e) => {
      e.stopPropagation();
      // @ts-ignore
      const boundBox = showRef?.current?.getBoundingClientRect();
      setShow(
        show
          ? false
          : { x: boundBox?.left, y: boundBox?.top + boundBox?.height }
      );
    },
    [show]
  );
  const disableChannel = useCallback(async () => {
    if (
      !(await deleteDialog(
        t(
          'disable_channel_text',
          'You cannot plan new posts for it until you turn it on again.'
        ),
        t('disable_channel_yes', 'Turn off'),
        t('disable_channel_question', 'Turn off this channel?')
      ))
    ) {
      return;
    }
    await fetch('/integrations/disable', {
      method: 'POST',
      body: JSON.stringify({
        id,
      }),
    });
    toast.show(t('channel_disabled', 'Channel Disabled'), 'success');
    setShow(false);
    onChange(false);
  }, [t]);
  const deleteChannel = useCallback(async () => {
    if (
      !(await deleteDialog(
        t(
          'delete_channel_text',
          'It is removed from SocialFLy with its connection. Nothing is deleted on Facebook.'
        ),
        t('delete', 'Delete'),
        t('delete_channel_question', 'Delete {{name}}?', {
          name: findIntegration?.name,
        }),
        undefined,
        true
      ))
    ) {
      return;
    }
    const deleteIntegration = await fetch('/integrations', {
      method: 'DELETE',
      body: JSON.stringify({
        id,
      }),
    });
    if (deleteIntegration.status === 406) {
      toast.show(
        t('delete_posts_before_channel', 'You have to delete all the posts associated with this channel before deleting it'),
        'warning'
      );
      return;
    }
    // Clean up extension refresh token if applicable
    if (
      extensionId &&
      typeof chrome !== 'undefined' &&
      chrome?.runtime?.sendMessage
    ) {
      try {
        chrome.runtime.sendMessage(
          extensionId,
          { type: 'REMOVE_REFRESH_TOKEN', integrationId: id },
          () => {
            if (chrome.runtime.lastError) {
              return;
            }
          }
        );
      } catch {
        // Silently ignore
      }
    }
    toast.show(t('channel_deleted', 'Channel Deleted'), 'success');
    setShow(false);
    onChange(true);
  }, [t, extensionId, id, findIntegration]);

  const enableChannel = useCallback(async () => {
    await fetch('/integrations/enable', {
      method: 'POST',
      body: JSON.stringify({
        id,
      }),
    });
    toast.show(t('channel_enabled', 'Channel Enabled'), 'success');
    setShow(false);
    onChange(false);
  }, [t]);

  const editTimeTable = useCallback(() => {
    const findIntegration = integrations.find(
      (integration) => integration.id === id
    );
    modal.openModal({
      withCloseButton: true,
      closeOnEscape: false,
      closeOnClickOutside: false,
      askClose: true,
      size: '440px',
      title: t('posting_times', 'Posting times'),
      children: <TimeTable integration={findIntegration!} mutate={mutate} />,
    });
    setShow(false);
  }, [integrations, t]);

  const copyChannelId = useCallback(
    (integration: Integrations) => async () => {
      setShow(false);
      const channelId = integration.id;
      copy(channelId);
      toast.show(t('channel_id_copied', 'Channel ID copied to clipboard'), 'success');
    },
    [t]
  );

  const createPost = useCallback(
    (integration: Integrations) => async () => {
      setShow(false);

      const { date } = await (
        await fetch(`/posts/find-slot/${integration.id}`)
      ).json();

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
            reopenModal={createPost(integration)}
            mutate={reloadCalendarView}
            integrations={integrations}
            selectedChannels={[integration.id]}
            // focusedChannel={integration.id}
            date={fromUtc(date)}
          />
        ),
        size: '80%',
        title: ``,
      });
    },
    [integrations]
  );

  const changeBotPicture = useCallback(() => {
    const findIntegration = integrations.find(
      (integration) => integration.id === id
    );
    modal.openModal({
      classNames: {
        modal: 'w-[100%] max-w-[600px] bg-transparent text-textColor',
      },
      size: '100%',
      withCloseButton: false,
      closeOnEscape: true,
      closeOnClickOutside: true,
      children: (
        <BotPicture
          canChangeProfilePicture={canChangeProfilePicture}
          canChangeNickName={canChangeNickName}
          integration={findIntegration!}
          mutate={mutate}
        />
      ),
    });
    setShow(false);
  }, [integrations]);
  const additionalSettings = useCallback(() => {
    const findIntegration = integrations.find(
      (integration) => integration.id === id
    );
    modal.openModal({
      title: t('additional_settings', 'Additional Settings'),
      children: (
        <SettingsModal
          // @ts-ignore
          integration={findIntegration}
          onClose={() => {
            mutate();
            toast.show(t('settings_updated', 'Settings Updated'), 'success');
          }}
        />
      ),
    });
    setShow(false);
  }, [integrations, t]);
  const addToCustomer = useCallback(() => {
    const findIntegration = integrations.find(
      (integration) => integration.id === id
    );
    modal.openModal({
      size: '440px',
      title: t('group_move', 'Move to a group'),
      withCloseButton: true,
      closeOnEscape: true,
      closeOnClickOutside: true,
      children: (
        <CustomerModal
          integrations={[findIntegration as any]}
          onClose={mutate}
        />
      ),
    });
    setShow(false);
  }, [integrations, t]);
  const suggestReconnect = useCallback(() => {
    reconnectSuggested(findIntegration)();
    setShow(false);
  }, [findIntegration, reconnectSuggested]);
  const renameChannel = useCallback(() => {
    const findIntegration = integrations.find(
      (integration) => integration.id === id
    );
    modal.openModal({
      title: t('rename_channel', 'Rename channel'),
      children: (close) => (
        <RenameChannelModal
          name={findIntegration?.name || ''}
          id={id}
          close={close}
          onSave={() => {
            mutate();
            toast.show(t('channel_renamed', 'Channel Renamed'), 'success');
          }}
        />
      ),
    });
    setShow(false);
  }, [integrations, t]);
  const resetChannelName = useCallback(async () => {
    await fetch(`/integrations/${id}/custom-name`, {
      method: 'PUT',
      body: JSON.stringify({ name: '' }),
    });
    mutate();
    toast.show(t('channel_name_reset', 'Channel name reset'), 'success');
    setShow(false);
  }, [id, t]);
  const updateCredentials = useCallback(() => {
    modal.openModal({
      title: t('custom_url', 'Custom URL'),
      withCloseButton: false,
      classNames: {
        modal: 'md',
      },
      children: (
        <CustomVariables
          identifier={findIntegration.identifier}
          gotoUrl={(url: string) => router.push(url)}
          variables={findIntegration.customFields}
        />
      ),
    });
  }, [t]);

  const item = (
    icon: string,
    label: ReactNode,
    onClick: () => void,
    danger = false
  ) => (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={clsx(
        'w-full h-[42px] mobile:h-[48px] px-[12px] flex items-center gap-[12px] rounded-[10px] text-[14px] mobile:text-[15px] font-[500] text-start hover:bg-boxHover focus-visible:bg-boxHover outline-none transition-colors',
        danger && 'text-[#c4281c] dark:text-[#ff8a80]'
      )}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={clsx('shrink-0', !danger && 'text-textItemBlur')}
      >
        <path d={icon} />
      </svg>
      {label}
    </button>
  );

  const menuKeys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setShow(false);
      ref.current?.querySelector<HTMLElement>('button')?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') {
      return;
    }
    e.preventDefault();
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') || []
    );
    const now = items.indexOf(document.activeElement as HTMLElement);
    items[
      (now + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    ]?.focus();
  };

  return (
    <div className="relative select-none flex" ref={ref} onKeyDown={menuKeys}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={!!show}
        aria-label={t('channel_menu', 'Options for {{name}}', {
          name: findIntegration?.name,
        })}
        onClick={changeShow}
        className="w-[32px] h-[32px] mobile:w-[44px] mobile:h-[44px] flex items-center justify-center rounded-[8px] text-textItemBlur hover:text-newTextColor hover:bg-boxHover transition-colors"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <circle cx="10" cy="4.5" r="1.6" />
          <circle cx="10" cy="10" r="1.6" />
          <circle cx="10" cy="15.5" r="1.6" />
        </svg>
      </button>
      <div>
        <div ref={showRef} />
      </div>
      {show && (
        <>
          <div
            className="hidden mobile:block fixed inset-0 z-[149] bg-black/50"
            onClick={(e) => {
              e.stopPropagation();
              setShow(false);
            }}
          />
          <div
            ref={menuRef}
            role="menu"
            onClick={(e) => e.stopPropagation()}
            style={{ left: show.x, top: show.y }}
            className="fixed z-[150] p-[6px] min-w-[240px] flex flex-col rounded-[14px] border border-newTableBorder bg-newBgColorInner text-newTextColor shadow-menu text-nowrap mobile:!inset-x-0 mobile:!top-auto mobile:bottom-0 mobile:rounded-b-none mobile:p-[12px] mobile:pb-[calc(12px+env(safe-area-inset-bottom))]"
          >
            <div className="hidden mobile:block px-[12px] pt-[4px] pb-[8px] text-[16px] font-[700] truncate">
              {findIntegration?.name}
            </div>
            {canDisable &&
              !findIntegration?.refreshNeeded &&
              !findIntegration?.inBetweenSteps &&
              item(
                'M12 5v14M5 12h14',
                t('channel_new_post', 'New post'),
                createPost(findIntegration!)
              )}
            {canDisable &&
              findIntegration?.refreshNeeded &&
              !findIntegration.customFields &&
              item(
                RECONNECT,
                t('connect_again', 'Connect again'),
                refreshChannel(findIntegration!)
              )}
            {!!suggestedFeatures('calendar', findIntegration).length &&
              item(
                RECONNECT,
                t('reconnect_for_updates', 'Reconnect for the latest updates'),
                suggestReconnect
              )}
            {!!findIntegration?.isCustomFields &&
              item(
                'M15 7a4 4 0 1 1-3.5 6L4 20.5V17l2-2 2-2 3.2-3.2A4 4 0 0 1 15 7z',
                t('update_credentials', 'Update Credentials'),
                updateCredentials
              )}
            {item(
              'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
              t('posting_times', 'Posting times'),
              editTimeTable
            )}
            {findIntegration?.additionalSettings !== '[]' &&
              item(
                'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4',
                t('additional_settings', 'Additional Settings'),
                additionalSettings
              )}
            {(canChangeProfilePicture || canChangeNickName) &&
              item(
                'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 20a7 7 0 0 1 14 0',
                <>
                  {t('change_bot', 'Change Bot')}{' '}
                  {[
                    canChangeProfilePicture && t('picture', 'Picture'),
                    canChangeNickName && t('label_nickname', 'Nickname'),
                  ]
                    .filter((f) => f)
                    .join(' / ')}
                </>,
                changeBotPicture
              )}
            {item(
              'M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1z',
              t('channel_rename', 'Rename'),
              renameChannel
            )}
            {findIntegration?.name !== findIntegration?.originalName &&
              item(
                'M4 9h11a5 5 0 0 1 0 10h-4M8 5L4 9l4 4',
                t('reset_channel_name', 'Reset to original name'),
                resetChannelName
              )}
            {item(
              'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
              t('group_move', 'Move to a group'),
              addToCustomer
            )}
            {/* only the public API asks for it */}
            {extrasEnabled && item(
              'M9 9h10v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zM15 9V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2',
              t('copy_id', 'Copy Channel ID'),
              copyChannelId(findIntegration)
            )}
            <div className="my-[6px] mx-[12px] h-[1px] bg-newTableBorder" />
            {canEnable &&
              item(
                POWER,
                t('channel_turn_on', 'Turn on'),
                enableChannel
              )}
            {canDisable &&
              item(
                POWER,
                t('channel_turn_off', 'Turn off'),
                disableChannel
              )}
            {item(
              'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
              t('delete', 'Delete'),
              deleteChannel,
              true
            )}
          </div>
        </>
      )}
    </div>
  );
};
