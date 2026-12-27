'use client';

import { FC, useCallback } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { SettingsList } from '@gitroom/frontend/components/settings/settings.list';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { getTimezone } from '@gitroom/frontend/components/layout/set.timezone';

const useApprovedApps = () => {
  const fetch = useFetch();
  const load = useCallback(async () => {
    return (await fetch('/user/approved-apps')).json();
  }, []);
  return useSWR('approved-apps', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
};

export const ApprovedAppsComponent: FC = () => {
  const fetch = useFetch();
  const toaster = useToaster();
  const t = useT();
  const { data: apps, mutate } = useApprovedApps();

  const revokeApp = useCallback(
    (app: any) => async () => {
      if (
        await deleteDialog(
          t(
            'remove_app_access_text',
            '{{name}} will no longer be able to use your SocialFLy account.',
            {
              name: app.oauthApp?.name,
              interpolation: { escapeValue: false },
            }
          ),
          t('remove_app_access', 'Remove access'),
          t('remove_app_access_title', 'Remove access for this app?'),
          t('cancel', 'Cancel'),
          true
        )
      ) {
        try {
          const res = await fetch(`/user/approved-apps/${app.id}`, {
            method: 'DELETE',
          });
          if (!res.ok) {
            throw new Error();
          }
          toaster.show(t('app_access_removed', 'Access removed'), 'success');
          mutate();
        } catch {
          toaster.show(
            t(
              'app_access_not_removed',
              'We could not remove access. Please try again.'
            ),
            'warning'
          );
        }
      }
    },
    [t, mutate]
  );

  if (apps === undefined) {
    return null;
  }

  return (
    <SettingsList
      title={t('approved_apps_title', 'Approved apps')}
      description={t(
        'approved_apps_description',
        'Apps you allowed to use your SocialFLy account.'
      )}
      empty={t('no_approved_apps', 'No approved apps yet.')}
    >
      {apps?.map?.((app: any) => (
        <div
          key={app.id}
          className="flex items-center gap-[12px] min-h-[68px] px-[20px] mobile:px-[16px] py-[12px]"
        >
          {app.oauthApp?.picture?.path ? (
            <img
              src={app.oauthApp.picture.path}
              alt=""
              className="shrink-0 w-[40px] h-[40px] rounded-[10px] object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="shrink-0 w-[40px] h-[40px] rounded-[10px] bg-boxHover flex items-center justify-center text-[15px] font-[600] text-textItemBlur"
            >
              {app.oauthApp?.name?.[0]?.toUpperCase() || '?'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-[600] truncate">
              {app.oauthApp?.name}
            </div>
            {app.oauthApp?.description && (
              <div className="mt-[2px] text-[13px] text-textItemBlur break-words">
                {app.oauthApp.description}
              </div>
            )}
            <div className="mt-[2px] text-[13px] text-textItemBlur">
              {t('approved_app_since', 'Allowed on {{date}}', {
                date: new Date(app.createdAt).toLocaleDateString(undefined, {
                  timeZone: getTimezone(),
                }),
                interpolation: { escapeValue: false },
              })}
            </div>
          </div>
          <button
            type="button"
            aria-label={`${t('remove_app_access', 'Remove access')}: ${
              app.oauthApp?.name
            }`}
            onClick={revokeApp(app)}
            className="shrink-0 h-[44px] px-[12px] me-[-8px] rounded-[10px] text-[14px] font-[600] text-textItemBlur hover:text-bad hover:bg-boxHover transition-colors"
          >
            {t('remove_app_access', 'Remove access')}
          </button>
        </div>
      ))}
    </SettingsList>
  );
};
