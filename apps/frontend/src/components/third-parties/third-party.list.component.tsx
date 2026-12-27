'use client';

import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import React, { FC, useCallback, useState } from 'react';
import { Button } from '@gitroom/react/form/button';
import { useRouter } from 'next/navigation';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { FieldValues, FormProvider, useForm } from 'react-hook-form';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Input } from '@gitroom/react/form/input';
import { useToaster } from '@gitroom/react/toaster/toaster';

export const ApiModal: FC<{
  identifier: string;
  title: string;
  update: () => void;
}> = (props) => {
  const { title, identifier, update } = props;
  const fetch = useFetch();
  const router = useRouter();
  const modal = useModals();
  const toaster = useToaster();
  const t = useT();
  const [loading, setLoading] = useState(false);
  const closePopup = useCallback(() => {
    modal.closeAll();
  }, []);

  const methods = useForm({
    mode: 'onChange',
  });

  const close = useCallback(() => {
    if (closePopup) {
      return closePopup();
    }
    modal.closeAll();
  }, []);

  const submit = useCallback(
    async (data: FieldValues) => {
      setLoading(true);
      const add = await fetch(`/third-party/${identifier}`, {
        method: 'POST',
        body: JSON.stringify({
          api: data.api,
        }),
      });

      if (add.ok) {
        toaster.show(t('integration_added', 'Integration added'), 'success');
        if (closePopup) {
          closePopup();
        } else {
          modal.closeAll();
        }
        router.refresh();
        if (update) update();
        return;
      }

      const { message } = await add.json();

      methods.setError('api', {
        message,
      });

      setLoading(false);
    },
    [props]
  );

  return (
    <div>
      <FormProvider {...methods}>
        <form
          className="flex flex-col gap-[12px]"
          onSubmit={methods.handleSubmit(submit)}
        >
          <div className="text-[14px] leading-[1.5] text-textItemBlur">
            {t(
              'integration_api_key_help',
              'Copy the API key from your {{title}} account and paste it here.',
              { title, interpolation: { escapeValue: false } }
            )}
          </div>
          <Input
            label="API key"
            translationKey="integration_api_key"
            aria-label={t('integration_api_key', 'API key')}
            autoComplete="off"
            className="!h-[44px]"
            name="api"
          />
          <div className="flex justify-end">
            <Button
              loading={loading}
              type="submit"
              className="!h-[44px] mobile:flex-1"
            >
              {t('add_integration_button', 'Add integration')}
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  );
};

export const ThirdPartyListComponent: FC<{ reload: () => void }> = (props) => {
  const fetch = useFetch();
  const modals = useModals();
  const t = useT();
  const { reload } = props;

  const integrationsList = useCallback(async () => {
    return (await fetch('/third-party/list')).json();
  }, []);

  const { data } = useSWR('third-party-list', integrationsList, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
  });

  const addApiKey = useCallback(
    (title: string, identifier: string) => () => {
      modals.openModal({
        title: t('connect_integration_title', 'Connect {{title}}', {
          title,
          interpolation: { escapeValue: false },
        }),
        withCloseButton: true,
        children: (
          <ApiModal identifier={identifier} title={title} update={reload} />
        ),
      });
    },
    [t, reload]
  );

  // Installed on the other platform, not connected here with an API key.
  // noopener: the page it ends on closes itself when it has an opener
  const install = useCallback(
    (installUrl: string) => () => {
      window.open(installUrl, '_blank', 'noopener,noreferrer');
    },
    []
  );

  if (!data?.length) {
    return null;
  }

  return (
    <div className="flex flex-col gap-[12px]">
      <h4 className="text-[16px] font-[700]">
        {t('integrations_you_can_add', 'You can add')}
      </h4>
      <div className="border border-newTableBorder rounded-[14px] divide-y divide-newTableBorder">
        {data.map((p: any) => (
          <div
            key={p.identifier}
            className="flex items-center gap-[12px] min-h-[68px] px-[20px] mobile:px-[16px] py-[12px]"
          >
            <img
              alt=""
              className="shrink-0 w-[40px] h-[40px] rounded-[10px]"
              src={`/icons/third-party/${p.identifier}.png`}
            />
            <div className="flex-1 min-w-0">
              <div className="text-[14px] font-[600] break-words">
                {p.title}
              </div>
              <div className="mt-[2px] text-[13px] leading-[1.45] text-textItemBlur break-words">
                {p.description}
              </div>
            </div>
            <Button
              secondary={true}
              className="shrink-0 !h-[44px]"
              aria-label={`${t('add', 'Add')}: ${p.title}`}
              onClick={
                p.installUrl
                  ? install(p.installUrl)
                  : addApiKey(p.title, p.identifier)
              }
            >
              {t('add', 'Add')}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};
