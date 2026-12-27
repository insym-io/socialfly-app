'use client';

import {
  SettingsList,
  SettingsRow,
} from '@gitroom/frontend/components/settings/settings.list';
import { Button } from '@gitroom/react/form/button';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import React, { useCallback, useMemo } from 'react';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { capitalize } from 'lodash';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { Input } from '@gitroom/react/form/input';
import { useForm, FormProvider, useWatch } from 'react-hook-form';
import { Select } from '@gitroom/react/form/select';
import { Checkbox } from '@gitroom/react/form/checkbox';
import { classValidatorResolver } from '@hookform/resolvers/class-validator';
import { AddTeamMemberDto } from '@gitroom/nestjs-libraries/dtos/settings/add.team.member.dto';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';
import copy from 'copy-to-clipboard';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

const roles = [
  {
    name: 'User',
    value: 'USER',
  },
  {
    name: 'Admin',
    value: 'ADMIN',
  },
];
export const AddMember = () => {
  const modals = useModals();
  const fetch = useFetch();
  const toast = useToaster();
  const resolver = useMemo(() => {
    return classValidatorResolver(AddTeamMemberDto);
  }, []);
  const form = useForm({
    values: {
      email: '',
      role: '',
      sendEmail: true,
    },
    resolver,
    mode: 'onChange',
  });
  const sendEmail = useWatch({
    control: form.control,
    name: 'sendEmail',
  });
  const submit = useCallback(
    async (values: { email: string; role: string; sendEmail: boolean }) => {
      const response = await fetch('/settings/team', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      if (!response.ok) {
        const { message } = await response.json().catch(() => ({} as any));
        toast.show(
          (Array.isArray(message) ? message[0] : message) ||
            t('could_not_send_invitation', 'Could not send the invitation'),
          'warning'
        );
        return;
      }
      const { url, emailFailed } = await response.json();
      if (emailFailed) {
        copy(url);
        modals.closeAll();
        toast.show(
          t(
            'invitation_email_failed_link_copied',
            'The invitation email could not be sent. The link was copied to your clipboard'
          ),
          'warning'
        );
        return;
      }
      if (values.sendEmail) {
        modals.closeAll();
        toast.show(t('invitation_link_sent', 'Invitation link sent'));
        return;
      }
      copy(url);
      modals.closeAll();
      toast.show(t('link_copied_to_clipboard', 'Link copied to clipboard'));
    },
    []
  );

  const t = useT();

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(submit)}>
        <div className="relative flex gap-[10px] flex-col flex-1">
          {sendEmail && (
            <Input
              label="Email"
              placeholder={t('enter_email', 'Enter email')}
              name="email"
            />
          )}
          <Select label="Role" name="role">
            <option value="">{t('select_role', 'Select Role')}</option>
            {roles.map((role) => (
              <option key={role.value} value={role.value}>
                {role.name}
              </option>
            ))}
          </Select>
          <div className="flex items-center gap-[10px] text-[14px]">
            <div>
              <Checkbox name="sendEmail" />
            </div>
            <div>
              {t('send_invitation_via_email', 'Send invitation via email?')}
            </div>
          </div>
          <Button type="submit" className="mt-[18px]">
            {sendEmail
              ? t('send_invitation_link', 'Send Invitation Link')
              : t('copy_link', 'Copy Link')}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
};
export const TeamsComponent = () => {
  const fetch = useFetch();
  const user = useUser();
  const modals = useModals();
  const toast = useToaster();
  const t = useT();
  const myLevel = user?.role === 'USER' ? 0 : user?.role === 'ADMIN' ? 1 : 2;
  const getLevel = useCallback(
    (role: 'USER' | 'ADMIN' | 'SUPERADMIN') =>
      role === 'USER' ? 0 : role === 'ADMIN' ? 1 : 2,
    []
  );
  const loadTeam = useCallback(async () => {
    return (await (await fetch('/settings/team')).json()).users as Array<{
      id: string;
      role: 'SUPERADMIN' | 'ADMIN' | 'USER';
      user: {
        email: string;
        id: string;
      };
    }>;
  }, []);
  const addMember = useCallback(() => {
    modals.openModal({
      classNames: {
        modal: 'bg-transparent text-textColor',
      },
      title: t('top_title_add_member', 'Add Member'),
      withCloseButton: true,
      children: <AddMember />,
    });
  }, [t]);
  const { data, mutate } = useSWR('/api/teams', loadTeam, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
  });
  const changeRole = useCallback(
    (member: {
        role: 'SUPERADMIN' | 'ADMIN' | 'USER';
        user: {
          id: string;
        };
      }) =>
      async (e: React.ChangeEvent<HTMLSelectElement>) => {
        const role = e.target.value as 'ADMIN' | 'USER';
        if (!role || role === member.role) {
          return;
        }
        if (
          !(await deleteDialog(
            t(
              'are_you_sure_change_member_role',
              'Are you sure you want to change this team member role?'
            ),
            t('yes_change_it', 'Yes, change it!')
          ))
        ) {
          await mutate();
          return;
        }
        const response = await fetch(`/settings/team/${member.user.id}`, {
          method: 'PUT',
          body: JSON.stringify({ role }),
        });
        if (!response.ok) {
          toast.show(
            t('could_not_update_role', 'Could not update the role'),
            'warning'
          );
          await mutate();
          return;
        }
        const { emailFailed } = await response.json();
        if (emailFailed) {
          toast.show(
            t(
              'role_updated_email_failed',
              'Role updated, but the notification email could not be sent'
            ),
            'warning'
          );
        } else {
          toast.show(t('role_updated', 'Role updated'));
        }
        await mutate();
      },
    [t]
  );
  const remove = useCallback(
    (toRemove: {
        user: {
          id: string;
        };
      }) =>
      async () => {
        if (
          !(await deleteDialog(
            t(
              'are_you_sure_remove_team_member',
              'Are you sure you want to remove this team member?'
            )
          ))
        ) {
          return;
        }
        await fetch(`/settings/team/${toRemove.user.id}`, {
          method: 'DELETE',
        });
        await mutate();
      },
    [t]
  );

  return (
    <SettingsList
      title={t('team_members', 'Team Members')}
      description={t(
        'invite_your_assistant_or_team_member_to_manage_your_account',
        'Invite your assistant or team member to manage your account'
      )}
      addLabel={t('add_another_member', 'Add another member')}
      onAdd={addMember}
    >
      {data?.map((p) => (
        <SettingsRow
          key={p.user.id}
          title={p.user.email}
          onDelete={+myLevel > +getLevel(p.role) ? remove(p) : undefined}
          deleteLabel={t('remove', 'Remove')}
        >
          {+myLevel === 2 && +getLevel(p.role) < 2 ? (
            <div className="w-[130px]">
              <Select
                label=""
                name={`role-${p.user.id}`}
                disableForm={true}
                hideErrors={true}
                value={p.role}
                onChange={changeRole(p)}
              >
                <option value="USER">{t('user', 'User')}</option>
                <option value="ADMIN">{t('admin', 'Admin')}</option>
              </Select>
            </div>
          ) : (
            <span className="px-[12px] text-[13px] text-textItemBlur">
              {p.role === 'USER'
                ? t('user', 'User')
                : p.role === 'ADMIN'
                ? t('admin', 'Admin')
                : t('super_admin', 'Super Admin')}
            </span>
          )}
        </SettingsRow>
      ))}
    </SettingsList>
  );
};
