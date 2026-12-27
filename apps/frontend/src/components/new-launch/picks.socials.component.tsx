'use client';

import { FC } from 'react';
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
        {availableIntegrations.map((integration) => (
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
        'flex flex-1 flex-wrap gap-[8px]',
        // many Pages: the list scrolls instead of pushing the text away
        'max-h-[156px] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner',
        locked && 'pointer-events-none'
      )}
    >
      {availableIntegrations.map((integration) => {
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
  );
};
