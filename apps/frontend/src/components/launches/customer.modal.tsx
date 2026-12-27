'use client';

import React, { FC, useCallback, useEffect, useState } from 'react';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { Integration } from '@prisma/client';
import useSWR from 'swr';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { Button } from '@gitroom/react/form/button';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
export const CustomerModal: FC<{
  integration: Integration & {
    customer?: {
      id: string;
      name: string;
    };
  };
  onClose: () => void;
}> = (props) => {
  const t = useT();

  const fetch = useFetch();
  const { onClose, integration } = props;
  const [customer, setCustomer] = useState(
    integration.customer?.name || undefined
  );
  const modal = useModals();
  const loadCustomers = useCallback(async () => {
    return (await fetch('/integrations/customers')).json();
  }, []);
  const removeFromCustomer = useCallback(async () => {
    saveCustomer(true);
  }, []);
  const saveCustomer = useCallback(
    async (removeCustomer?: boolean) => {
      if (!customer) {
        return;
      }
      await fetch(`/integrations/${integration.id}/customer-name`, {
        method: 'PUT',
        body: JSON.stringify({
          name: removeCustomer ? '' : customer,
        }),
      });
      modal.closeAll();
      onClose();
    },
    [customer]
  );
  const { data } = useSWR('/customers', loadCustomers);
  return (
    <form
      className="w-full flex flex-col gap-[20px]"
      onSubmit={(e) => {
        e.preventDefault();
        saveCustomer();
      }}
    >
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="customer-name" className="text-[14px] font-[600]">
          {t('group_name', 'Group name')}
        </label>
        <input
          id="customer-name"
          list="customer-name-options"
          value={customer ?? ''}
          onChange={(e) => setCustomer(e.target.value)}
          autoFocus={true}
          autoComplete="off"
          className="h-[46px] px-[14px] rounded-[10px] border border-newTableBorder bg-newBgColorInner text-[15px] outline-none focus:border-btnPrimary"
        />
        <div className="text-[13px] leading-[1.5] text-textItemBlur">
          {t(
            'group_name_text',
            'Choose a group you have or type a new name. Pages in a group are shown together in the calendar.'
          )}
        </div>
        <datalist id="customer-name-options">
          {(data?.map((p: any) => p.name) || []).map((name: string) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>
      <div className="flex justify-end gap-[10px] mobile:flex-col-reverse">
        {!!integration?.customer?.name && (
          <Button secondary={true} className="!h-[44px]" onClick={removeFromCustomer}>
            {t('group_remove', 'Remove from group')}
          </Button>
        )}
        <Button type="submit" className="!h-[44px]" disabled={!customer?.trim()}>
          {t('save', 'Save')}
        </Button>
      </div>
    </form>
  );
};
