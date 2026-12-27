'use client';

import { SourceCodeComponent } from '@gitroom/frontend/components/settings/source.code.component';
import React from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import dynamic from 'next/dynamic';
import AuthenticationComponent from '@gitroom/frontend/components/settings/authentication.component';
import EmailNotificationsComponent from '@gitroom/frontend/components/settings/email-notifications.component';
import ShortlinkPreferenceComponent from '@gitroom/frontend/components/settings/shortlink-preference.component';
import AutoLinkPreviewComponent from '@gitroom/frontend/components/settings/auto-link-preview.component';
import DeleteAccountComponent from '@gitroom/frontend/components/settings/delete-account.component';

const MetricComponent = dynamic(
  () => import('@gitroom/frontend/components/settings/metric.component'),
  {
    ssr: false,
  }
);

export const GlobalSettings = () => {
  const t = useT();
  return (
    <div className="flex flex-col">
      <h3 className="text-[20px] font-[700] tracking-[-0.01em]">
        {t('settings_account', 'Account')}
      </h3>
      <AuthenticationComponent />
      <MetricComponent />
      <EmailNotificationsComponent />
      <DeleteAccountComponent />
      <SourceCodeComponent />
    </div>
  );
};

// Who may change these is decided by each of them
export const LinkSettings = () => {
  const t = useT();
  return (
    <div className="flex flex-col">
      <h3 className="text-[20px] font-[700] tracking-[-0.01em]">
        {t('settings_links', 'Links')}
      </h3>
      <ShortlinkPreferenceComponent />
      <AutoLinkPreviewComponent />
    </div>
  );
};
