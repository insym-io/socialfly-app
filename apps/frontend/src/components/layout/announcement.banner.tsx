'use client';

import { FC, useCallback, useState } from 'react';
import clsx from 'clsx';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Button } from '@gitroom/react/form/button';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { getTimezone } from '@gitroom/frontend/components/layout/set.timezone';

type AnnouncementColor = 'INFO' | 'WARNING' | 'ERROR';

interface Announcement {
  id: string;
  title: string;
  description: string;
  color: AnnouncementColor;
  createdAt: string;
}

const styles: Record<AnnouncementColor, string> = {
  INFO: 'bg-boxFocused text-textItemFocused',
  WARNING:
    'bg-newBgColorInner border border-newTableBorder text-newTextColor hover:bg-boxHover',
  ERROR:
    'bg-newBgColorInner border border-newTableBorder text-[#c4281c] dark:text-[#ff8a80] hover:bg-boxHover',
};

const useAnnouncements = () => {
  const fetch = useFetch();
  return useSWR<Announcement[]>(
    '/announcements',
    async () => {
      return (await fetch('/announcements')).json();
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      revalidateIfStale: false,
    }
  );
};

const AnnouncementDetailModal: FC<{
  announcement: Announcement;
  close: () => void;
  isAdmin: boolean;
  onDelete: (id: string) => Promise<void>;
}> = ({ announcement, close, isAdmin, onDelete }) => {
  const t = useT();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = useCallback(async () => {
    if (
      !(await deleteDialog(
        t(
          'delete_announcement_text',
          'It disappears for everyone. This cannot be undone.'
        ),
        t('delete', 'Delete'),
        t('delete_announcement_title', 'Delete this announcement?'),
        t('cancel', 'Cancel'),
        true
      ))
    ) {
      return;
    }
    setDeleting(true);
    try {
      await onDelete(announcement.id);
      close();
    } finally {
      setDeleting(false);
    }
  }, [announcement.id, onDelete]);

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="text-textItemBlur text-[13px]">
        {new Date(announcement.createdAt).toLocaleDateString(undefined, {
          timeZone: getTimezone(),
        })}
      </div>
      <div className="whitespace-pre-wrap break-words text-[15px] leading-[1.5]">
        {announcement.description}
      </div>
      {isAdmin && (
        <div className="flex justify-end">
          <Button
            onClick={handleDelete}
            loading={deleting}
            className="!h-[44px] !bg-[#d02c20] !text-white"
          >
            {t('delete_announcement_button', 'Delete announcement')}
          </Button>
        </div>
      )}
    </div>
  );
};

export const AnnouncementBanner: FC = () => {
  const { data: announcements, mutate } = useAnnouncements();
  const user = useUser();
  const fetch = useFetch();
  const { openModal } = useModals();
  const t = useT();

  const handleDelete = useCallback(
    async (id: string) => {
      await fetch(`/announcements/${id}`, {
        method: 'DELETE',
      });
      await mutate();
    },
    [fetch, mutate]
  );

  const handleClick = useCallback(
    (announcement: Announcement) => () => {
      openModal({
        title: announcement.title,
        children: (close) => (
          <AnnouncementDetailModal
            announcement={announcement}
            close={close}
            isAdmin={!!user?.isSuperAdmin}
            onDelete={handleDelete}
          />
        ),
      });
    },
    [user?.isSuperAdmin, handleDelete]
  );

  if (!announcements?.length) return null;

  const latest = announcements[0];

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={handleClick(latest)}
        className={clsx(
          'w-full min-h-[44px] mb-[8px] mobile:mb-0 px-[16px] py-[8px] flex items-center justify-center gap-[10px] rounded-[14px] mobile:rounded-none text-[14px] font-[600] transition-colors',
          styles[latest.color] || styles.INFO
        )}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0"
        >
          {latest.color === 'WARNING' || latest.color === 'ERROR' ? (
            <path d="M12 9v4M12 17h.01M10.3 4 2.5 17.5A2 2 0 0 0 4.2 20.5h15.6a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0Z" />
          ) : (
            <>
              <circle cx="12" cy="12" r="10" />
              <path d="M12 16v-4M12 8h.01" />
            </>
          )}
        </svg>
        <span className="min-w-0 break-words text-start">{latest.title}</span>
        {announcements.length > 1 && (
          <span className="shrink-0 font-[500]">
            {t('announcements_more', '+{{count}} more', {
              count: announcements.length - 1,
            })}
          </span>
        )}
      </button>
      <style>{`#left-menu {padding-top: ${
        user?.isSuperAdmin ? '100px' : '60px'
      } !important;}`}</style>
    </>
  );
};
