'use client';

import { withContinueProvider } from '../with-continue-provider';

interface FacebookItem {
  id: string;
  username: string;
  name: string;
  disabledReason?: 'not_granted';
  picture: {
    data: {
      url: string;
    };
  };
}

export const FacebookContinue = withContinueProvider<FacebookItem, string>({
  endpoint: 'pages',
  swrKey: 'load-facebook-pages',
  titleKey: 'pages_choose_one',
  titleDefault: 'Choose a Page',
  titleMultipleKey: 'pages_choose_many',
  titleMultipleDefault: 'Choose the Pages to connect',
  emptyStateMessages: [
    {
      key: 'pages_none',
      text: 'Facebook did not share any Page with SocialFLy.',
    },
    {
      key: 'pages_none_text',
      text: 'Connect again and choose "Opt in to all current and future Pages" on the Facebook screen. You need to be able to manage the Page.',
    },
  ],
  getDisabledMessage: (item) =>
    item.disabledReason === 'not_granted'
      ? {
          caption: {
            key: 'not_selectable_page_not_granted_to_postiz',
            text: 'Not selectable: page not granted to SocialFLy',
          },
          tooltip: {
            key: 'you_did_not_grant_postiz_access_to_this_page',
            text: 'You did not grant SocialFLy access to this Page in the Facebook dialog.\nReconnect the channel, click Edit settings on the Facebook screen, choose to opt in to current Pages only, and tick this Page together with your other connected Pages.',
          },
        }
      : undefined,
  multiple: true,
  getItemId: (item) => item.id,
  getSelectionValue: (item) => item.id,
  transformSaveData: (selection) => ({ page: selection }),
  isSelected: (item, selection) => selection === item.id,
  getSearchText: (item) => `${item.name} ${item.username || ''}`,
  renderItem: (item) => (
    <>
      <img
        className="w-[40px] h-[40px] rounded-[8px] shrink-0 object-cover"
        src={item.picture?.data?.url || '/no-picture.jpg'}
        alt=""
        loading="lazy"
      />
      <div className="min-w-0 flex-1">
        <div className="truncate">{item.name}</div>
        {!!item.username && (
          <div className="truncate text-[12px] opacity-60">
            @{item.username}
          </div>
        )}
      </div>
    </>
  ),
});
