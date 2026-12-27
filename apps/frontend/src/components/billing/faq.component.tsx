'use client';

import { FC, ReactNode } from 'react';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import DeleteAccountComponent from '@gitroom/frontend/components/settings/delete-account.component';

const useFaqList = () => {
  const user = useUser();
  const t = useT();
  return [
    ...(user?.allowTrial
      ? [
          {
            title: t('faq_trial_charge', 'Will I be charged during the trial?'),
            description: t(
              'faq_trial_charge_text',
              'No. We check that your card works by holding $1 and releasing it straight away. You can cancel in Billing at any time, without talking to anyone.'
            ),
          },
        ]
      : []),
    {
      title: t('faq_pages', 'What counts as a Page?'),
      description: t(
        'faq_pages_text',
        'Each Facebook Page you connect counts as one. You can disconnect a Page at any time to make room for another.'
      ),
    },
    {
      title: t('faq_people', 'Who can I invite?'),
      description: t(
        'faq_people_text',
        'On Team and Agency you can invite colleagues or clients. They plan posts with you and never need your Facebook password.'
      ),
    },
    ...(user?.tier?.current === 'FREE'
      ? [
          {
            title: t('faq_how_can_i_delete_my_account', 'How can I delete my account?'),
            description: t(
              'faq_delete_text',
              'You can delete your account with all its workspaces, connected Pages and posts. This cannot be undone.'
            ),
            content: <DeleteAccountComponent isLink={true} />,
          },
        ]
      : []),
  ];
};

export const FAQSection: FC<{
  title: string;
  description: string;
  content?: ReactNode;
}> = ({ title, description, content }) => (
  <details className="group border-b border-newTableBorder last:border-b-0">
    <summary className="min-h-[56px] py-[14px] flex items-center gap-[16px] cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[15px] font-[600]">
      <span className="flex-1">{title}</span>
      <svg
        width="20"
        height="20"
        viewBox="0 0 20 20"
        fill="none"
        aria-hidden="true"
        className="shrink-0 text-textItemBlur transition-transform group-open:rotate-180"
      >
        <path
          d="M5 7.5L10 12.5L15 7.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </summary>
    <div className="pb-[18px] max-w-[640px] text-[15px] leading-[1.6] text-textItemBlur">
      {description}
      {!!content && <div className="mt-[12px]">{content}</div>}
    </div>
  </details>
);

export const FAQComponent: FC = () => {
  const t = useT();
  const list = useFaqList();
  return (
    <section className="mt-[40px]">
      <h2 className="mb-[8px] text-[18px] font-[700]">
        {t('faq_title', 'Questions')}
      </h2>
      {list.map((item) => (
        <FAQSection key={item.title} {...item} />
      ))}
    </section>
  );
};
