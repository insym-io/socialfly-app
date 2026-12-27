'use client';

import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { ThirdPartyListComponent } from '@gitroom/frontend/components/third-parties/third-party.list.component';
import { SettingsList } from '@gitroom/frontend/components/settings/settings.list';
import React, { FC, useCallback } from 'react';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';

const DeleteIntegration: FC<{
  reload: () => void;
  tParty: { id: string; name: string };
}> = ({ tParty, reload }) => {
  const fetch = useFetch();
  const t = useT();
  const toaster = useToaster();

  const deleteIntegration = async () => {
    if (
      !(await deleteDialog(
        t(
          'delete_integration_text',
          '{{name}} will no longer be connected to SocialFLy.',
          { name: tParty.name, interpolation: { escapeValue: false } }
        ),
        t('delete', 'Delete'),
        t('delete_integration_title', 'Delete this integration?'),
        t('cancel', 'Cancel'),
        true
      ))
    ) {
      return;
    }

    const res = await fetch(`/third-party/${tParty.id}`, {
      method: 'DELETE',
    });

    if (res.ok) {
      toaster.show(t('integration_deleted', 'Integration deleted'), 'success');
      reload();
    } else {
      toaster.show(
        t(
          'integration_not_deleted',
          'We could not delete the integration. Please try again.'
        ),
        'warning'
      );
    }
  };

  return (
    <button
      type="button"
      aria-label={`${t('delete', 'Delete')}: ${tParty.name}`}
      onClick={deleteIntegration}
      className="shrink-0 h-[44px] px-[12px] me-[-8px] rounded-[10px] text-[14px] font-[600] text-textItemBlur hover:text-bad hover:bg-boxHover transition-colors"
    >
      {t('delete', 'Delete')}
    </button>
  );
};

export const ThirdPartyComponent = () => {
  const t = useT();
  const fetch = useFetch();

  const integrations = useCallback(async () => {
    return (await fetch('/third-party')).json();
  }, []);

  const { data, isLoading, mutate } = useSWR('third-party', integrations, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
  });
  return (
    <div className="flex flex-col">
      <SettingsList
        title={t('integrations', 'Integrations')}
        description={t(
          'integrations_description',
          'Other services you use together with SocialFLy.'
        )}
        empty={
          isLoading
            ? t('loading', 'Loading')
            : t('no_integrations_yet', 'No integrations yet.')
        }
      >
        {data?.map?.((p: any) => (
          <div
            key={p.id}
            className="flex items-center gap-[12px] min-h-[68px] px-[20px] mobile:px-[16px] py-[12px]"
          >
            <ImageWithFallback
              fallbackSrc={`/icons/third-party/${p.identifier}.png`}
              src={`/icons/third-party/${p.identifier}.png`}
              className="shrink-0 rounded-[10px]"
              alt=""
              width={40}
              height={40}
            />
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-[600] truncate">{p.name}</div>
              {!!p.title && p.title !== p.name && (
                <div className="mt-[2px] text-[13px] text-textItemBlur truncate">
                  {p.title}
                </div>
              )}
            </div>
            <DeleteIntegration reload={mutate} tParty={p} />
          </div>
        ))}
      </SettingsList>
      <ThirdPartyListComponent reload={mutate} />
    </div>
  );
};
