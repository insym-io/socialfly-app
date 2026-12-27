'use client';

import { FC, useState } from 'react';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import clsx from 'clsx';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useShallow } from 'zustand/react/shallow';
import { useExistingData } from '@gitroom/frontend/components/launches/helpers/use.existing.data';
import ImageWithFallback from '@gitroom/react/helpers/image.with.fallback';
import { Check } from '@gitroom/frontend/components/launches/tags.component';
import { Integrations } from '@gitroom/frontend/components/launches/calendar.context';
import {
  isBrandMark,
  PlatformIcon,
} from '@gitroom/frontend/components/ui/platform.icon.component';

const PlatformBadge: FC<{ integration: Integrations; inactive?: boolean }> = ({
  integration,
  inactive,
}) => {
  return (
    <PlatformIcon
      identifier={integration.identifier}
      size={16}
      inactive={inactive}
      className="absolute z-10 bottom-0 -end-[5px]"
      iconClassName="rounded-[4px] min-w-[16px] min-h-[16px]"
      // a brand mark hangs a little off the corner, to hide less of the picture
      markClassName="-mb-[4px] -me-[4px] bg-newBgColorInner"
    />
  );
};

// a channel row with a checkbox, for the phone sheets
export const IntegrationListRow: FC<{
  integration: Integrations;
  selected: boolean;
  onClick: () => void;
  dimmed?: boolean;
}> = ({ integration, selected, onClick, dimmed }) => {
  // a brand mark can't be dimmed with its row (see isBrandMark)
  const dimParts =
    isBrandMark(integration.identifier) && dimmed && 'opacity-50';
  return (
    <div
      onClick={onClick}
      className={clsx(
        'flex items-center gap-[12px] py-[8px] cursor-pointer select-none',
        !isBrandMark(integration.identifier) && dimmed && 'opacity-50'
      )}
    >
      <div className="relative">
        <ImageWithFallback
          fallbackSrc="/no-picture.jpg"
          src={integration.picture || '/no-picture.jpg'}
          className={clsx('rounded-[8px] min-w-[40px] min-h-[40px]', dimParts)}
          alt={integration.identifier}
          width={40}
          height={40}
        />
        <PlatformBadge integration={integration} inactive={dimmed} />
      </div>
      <div
        className={clsx(
          'flex-1 min-w-0 truncate text-[14px] font-[600]',
          dimParts
        )}
      >
        {integration.name}
      </div>
      <div className={clsx(dimParts)}>
        <Check onChange={() => {}} value={selected} />
      </div>
    </div>
  );
};

export const PicksSocialsComponent: FC<{
  toolTip?: boolean;
  list?: boolean;
}> = ({ toolTip, list }) => {
  const t = useT();
  const exising = useExistingData();

  const {
    locked,
    addOrRemoveSelectedIntegration,
    integrations,
    selectedIntegrations,
  } = useLaunchStore(
    useShallow((state) => ({
      integrations: state.integrations,
      selectedIntegrations: state.selectedIntegrations,
      addOrRemoveSelectedIntegration: state.addOrRemoveSelectedIntegration,
      locked: state.locked,
    }))
  );

  const availableIntegrations = integrations.filter((f) => {
    if (exising.integration) {
      return (
        f.id === exising.integration ||
        !!exising.siblings?.some((sibling) => sibling.integration === f.id)
      );
    }
    return !f.inBetweenSteps && !f.disabled && !f.refreshNeeded;
  });

  const [search, setSearch] = useState('');
  const words = search.trim().toLowerCase();
  const shownIntegrations = words
    ? availableIntegrations.filter((p) => p.name.toLowerCase().includes(words))
    : availableIntegrations;
  const isSelected = (id: string) =>
    selectedIntegrations.some((p) => p.integration.id === id);
  const allSelected = shownIntegrations.every((p) => isSelected(p.id));
  // one at a time, so the Pages that stay keep their text and options
  const selectAll = () => {
    for (const integration of shownIntegrations) {
      if (isSelected(integration.id) === allSelected) {
        addOrRemoveSelectedIntegration(integration, {});
      }
    }
  };
  const tools = !exising.integration && availableIntegrations.length > 1 && (
    <div className="flex items-center gap-[12px]">
      {availableIntegrations.length > 12 && (
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('pages_search', 'Find a Page')}
          aria-label={t('pages_search', 'Find a Page')}
          className="flex-1 min-w-0 max-w-[260px] mobile:max-w-none h-[36px] mobile:h-[44px] px-[12px] rounded-[10px] border border-newTableBorder bg-newBgColorInner text-[14px] mobile:text-[16px] outline-none focus:border-btnPrimary"
        />
      )}
      {!!shownIntegrations.length && (
        <button
          type="button"
          onClick={selectAll}
          className="h-[36px] mobile:h-[44px] -ms-[10px] px-[10px] rounded-[8px] text-[13px] font-[600] text-textItemFocused hover:bg-btnSimple whitespace-nowrap"
        >
          {allSelected
            ? t('pages_choose_none', 'Choose none')
            : t('pages_choose_all', 'Choose all {{total}}', {
                total: shownIntegrations.length,
              })}
        </button>
      )}
    </div>
  );

  const toggleIntegration = (integration: Integrations) => () => {
    if (exising.integration) {
      return;
    }
    addOrRemoveSelectedIntegration(integration, {});
  };

  if (list) {
    return (
      <div
        className={clsx(
          'flex flex-col gap-[4px]',
          locked && 'pointer-events-none'
        )}
      >
        {tools}
        {shownIntegrations.map((integration) => (
          <IntegrationListRow
            key={integration.id}
            integration={integration}
            selected={selectedIntegrations.some(
              (p) => p.integration.id === integration.id
            )}
            onClick={toggleIntegration(integration)}
            dimmed={locked}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={clsx(
        'flex-1 min-w-0 flex flex-col gap-[4px]',
        locked && 'pointer-events-none'
      )}
    >
      <div
        className={clsx(
          'flex flex-wrap gap-[8px]',
          // many Pages: the list scrolls instead of pushing the text away
          'max-h-[156px] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner',
          locked && 'pointer-events-none'
        )}
      >
        {shownIntegrations.map((integration) => {
          const selected = selectedIntegrations.some(
            (p) => p.integration.id === integration.id
          );
          return (
            <button
              type="button"
              key={integration.id}
              aria-pressed={selected}
              onClick={toggleIntegration(integration)}
              {...(toolTip && {
                'data-tooltip-id': 'tooltip',
                'data-tooltip-content': integration.name,
              })}
              className={clsx(
                'flex items-center gap-[12px] h-[46px] ps-[6px] pe-[14px] max-w-[240px] rounded-[12px] border text-[14px] font-[600] transition-colors',
                selected
                  ? 'border-btnPrimary bg-boxFocused text-textItemFocused'
                  : 'border-newTableBorder text-textItemBlur hover:text-newTextColor hover:bg-boxHover'
              )}
            >
              <span className="relative shrink-0">
                <ImageWithFallback
                  fallbackSrc="/no-picture.jpg"
                  src={integration.picture || '/no-picture.jpg'}
                  className={clsx(
                    'rounded-[8px] w-[32px] h-[32px] object-cover',
                    locked && 'opacity-50'
                  )}
                  alt=""
                  width={32}
                  height={32}
                />
                <PlatformBadge integration={integration} inactive={locked} />
              </span>
              <span className={clsx('truncate', locked && 'opacity-50')}>
                {integration.name}
              </span>
            </button>
          );
        })}
      </div>
      {tools}
    </div>
  );
};
