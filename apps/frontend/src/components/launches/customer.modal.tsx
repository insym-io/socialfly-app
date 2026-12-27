'use client';

import React, { FC, useCallback, useState } from 'react';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { Integration } from '@prisma/client';
import useSWR from 'swr';
import clsx from 'clsx';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Button } from '@gitroom/react/form/button';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
type Channel = Integration & { customer?: { id: string; name: string } };

export const CustomerModal: FC<{
  // the Pages that move together
  integrations: Channel[];
  onClose: () => void;
}> = (props) => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const { onClose, integrations } = props;
  const same = integrations.every(
    (p) => p.customer?.id === integrations[0]?.customer?.id
  );
  const [customer, setCustomer] = useState(
    (same && integrations[0]?.customer?.name) || ''
  );
  const [saving, setSaving] = useState(false);
  const modal = useModals();
  const loadCustomers = useCallback(async () => {
    return (await fetch('/integrations/customers')).json();
  }, []);
  const saveCustomer = async (name: string) => {
    setSaving(true);
    let failed = 0;
    // one after the other: the first one creates a new group, the rest join it
    for (const { id } of integrations) {
      const saved = await fetch(`/integrations/${id}/customer-name`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      }).catch(() => null);
      failed += saved?.ok ? 0 : 1;
    }
    setSaving(false);
    if (failed) {
      toaster.show(
        t(
          'group_move_failed',
          '{{failed}} of {{total}} Pages could not be moved. Try again.',
          { failed, total: integrations.length }
        ),
        'warning'
      );
    }
    if (failed < integrations.length) {
      onClose();
    }
    if (!failed) {
      toaster.show(t('group_saved', 'Group saved'), 'success');
      modal.closeAll();
    }
  };
  const { data } = useSWR('/customers', loadCustomers);
  return (
    <form
      className="w-full flex flex-col gap-[20px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (customer.trim() && !saving) {
          saveCustomer(customer.trim());
        }
      }}
    >
      {!!data?.length && (
        <div
          role="group"
          aria-label={t('channel_groups', 'Groups')}
          className="flex flex-wrap gap-[8px] max-h-[200px] overflow-y-auto"
        >
          {data.map((p: any) => (
            <button
              type="button"
              key={p.id}
              aria-pressed={customer === p.name}
              onClick={() => setCustomer(p.name)}
              className={clsx(
                'max-w-full h-[40px] mobile:h-[44px] px-[14px] rounded-[10px] text-[14px] font-[600] truncate transition-colors',
                customer === p.name
                  ? 'bg-boxFocused text-textItemFocused'
                  : 'bg-btnSimple text-btnText hover:brightness-95'
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="customer-name" className="text-[14px] font-[600]">
          {t('group_name', 'Group name')}
        </label>
        <input
          id="customer-name"
          value={customer}
          onChange={(e) => setCustomer(e.target.value)}
          autoFocus={!data?.length}
          autoComplete="off"
          className="h-[46px] px-[14px] rounded-[10px] border border-newTableBorder bg-newBgColorInner text-[15px] outline-none focus:border-btnPrimary"
        />
        <div className="text-[13px] leading-[1.5] text-textItemBlur">
          {t(
            'group_name_text_2',
            'Choose a group you have or type a new name. You can then see the calendar and the statistics of one group at a time.'
          )}
        </div>
      </div>
      <div className="flex justify-end gap-[10px] mobile:flex-col-reverse">
        {integrations.some((p) => p.customer?.name) && (
          <Button secondary={true} className="!h-[44px]" disabled={saving} onClick={() => saveCustomer('')}>
            {t('group_remove', 'Remove from group')}
          </Button>
        )}
        <Button type="submit" className="!h-[44px]" loading={saving} disabled={saving || !customer.trim()}>
          {t('save', 'Save')}
        </Button>
      </div>
    </form>
  );
};
