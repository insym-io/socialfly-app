'use client';

import { FC, FormEvent, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { Input } from '@gitroom/react/form/input';
import { Button } from '@gitroom/react/form/button';

export const RenameGroup: FC<{
  id: string;
  name: string;
  close: () => void;
  onSave: () => void;
}> = ({ id, name, close, onSave }) => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const [value, setValue] = useState(name);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const response = await fetch(`/integrations/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name: value.trim() }),
    });
    if (!response.ok) {
      const { message } = await response.json().catch(() => ({} as any));
      toaster.show(
        (Array.isArray(message) ? message[0] : message) ||
          t('could_not_save_group', 'Could not save the group.'),
        'warning'
      );
      return;
    }
    toaster.show(t('group_saved', 'Group saved'), 'success');
    onSave();
    close();
  };

  return (
    <form onSubmit={save} className="w-full flex flex-col gap-[20px]">
      <Input
        name="name"
        disableForm={true}
        label={t('group_name', 'Group name')}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      <div className="flex justify-end">
        <Button
          type="submit"
          className="!h-[44px] mobile:w-full"
          disabled={!value.trim()}
        >
          {t('save', 'Save')}
        </Button>
      </div>
    </form>
  );
};
