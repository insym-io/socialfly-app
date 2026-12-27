'use client';

import { FC, RefObject, useEffect, useRef, useState } from 'react';
import {
  SelectedIntegrations,
  useLaunchStore,
} from '@gitroom/frontend/components/new-launch/store';
import clsx from 'clsx';
import SafeImage from '@gitroom/react/helpers/safe.image';
import {
  isBrandMark,
  PlatformIcon,
} from '@gitroom/frontend/components/ui/platform.icon.component';
import { useShallow } from 'zustand/react/shallow';
import { GlobalIcon } from '@gitroom/frontend/components/ui/icons';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useExistingData } from '@gitroom/frontend/components/launches/helpers/use.existing.data';

export function useHasScroll(ref: RefObject<HTMLElement | null>): boolean {
  const [hasHorizontalScroll, setHasHorizontalScroll] = useState(false);

  useEffect(() => {
    if (!ref.current) return;

    const checkScroll = () => {
      const el = ref.current;
      if (el) {
        setHasHorizontalScroll(el.scrollWidth > el.clientWidth);
      }
    };

    checkScroll(); // initial check

    const resizeObserver = new ResizeObserver(checkScroll);
    resizeObserver.observe(ref.current);

    const mutationObserver = new MutationObserver(checkScroll);
    mutationObserver.observe(ref.current, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      resizeObserver.disconnect();
      mutationObserver.disconnect();
    };
  }, [ref]);

  return hasHorizontalScroll;
}

export const SelectCurrent: FC = () => {
  const t = useT();
  const existingData = useExistingData();
  const {
    selectedIntegrations,
    current,
    setCurrent,
    locked,
    setHide,
  } = useLaunchStore(
    useShallow((state) => ({
      selectedIntegrations: state.selectedIntegrations,
      current: state.current,
      setCurrent: state.setCurrent,
      locked: state.locked,
      setHide: state.setHide,
    }))
  );

  const contentRef = useRef<HTMLDivElement>(null);
  const hasScroll = useHasScroll(contentRef);

  return (
    <>
      <div className="select-none left-0 absolute w-full z-[100] px-[20px] mobile:static mobile:px-0">
        <div
          ref={contentRef}
          className={clsx(
            'flex gap-[6px] mobile:gap-[4px] w-full overflow-x-auto scrollbar scrollbar-thumb-tableBorder scrollbar-track-secondary mobile:scrollbar-none',
            locked && 'pointer-events-none'
          )}
        >
          {/* an existing post opens on its channels, without the global mode */}
          {!existingData.integration && (
            <div
              onClick={() => {
                setHide(true);
                setCurrent('global');
              }}
              className={clsx(
                'cursor-pointer flex gap-[8px] rounded-[10px] h-[40px] px-[12px] mobile:w-[44px] mobile:h-[44px] mobile:px-0 shrink-0 justify-center items-center bg-btnSimple text-[13px] font-[600]',
                current !== 'global'
                  ? 'border border-transparent text-textItemBlur hover:text-newTextColor'
                  : 'border border-btnPrimary bg-boxFocused text-textItemFocused',
                locked && 'opacity-50'
              )}
            >
              <div>
                <GlobalIcon className="mobile:w-[24px] mobile:h-[24px]" />
              </div>
              <div className="mobile:hidden">
                {t('all_channels', 'All channels')}
              </div>
            </div>
          )}
          {/* a locked tab is dimmed, a brand mark can't be: only its avatar is
              (see isBrandMark). It is also bigger than the avatar of a tab, so
              it sits next to it, in a wider tab */}
          {selectedIntegrations.map(({ integration }) => (
            <div
              onClick={() => {
                setHide(true);
                setCurrent(integration.id);
              }}
              key={integration.id}
              className={clsx(
                'border cursor-pointer relative flex gap-[8px] h-[40px] mobile:h-[44px] mobile:shrink-0 rounded-[10px] items-center bg-btnSimple justify-center',
                isBrandMark(integration.identifier)
                  ? 'px-[6px] shrink-0'
                  : 'w-[40px] mobile:w-[44px]',
                !isBrandMark(integration.identifier) && locked && 'opacity-50',
                current === integration.id
                  ? 'border-btnPrimary !bg-boxFocused text-textItemFocused'
                  : 'border-transparent'
              )}
            >
              {/* an existing post keeps its channels, each with its own content */}
              {!existingData.integration && (
                <IsGlobal id={integration.id} />
              )}
              <div
                {...{
                  'data-tooltip-id': 'tooltip',
                  'data-tooltip-content': integration.name,
                }}
                className={clsx(
                  'relative w-full h-full rounded-full flex justify-center items-center filter transition-all duration-500',
                  isBrandMark(integration.identifier) && 'gap-[6px]'
                )}
              >
                <SafeImage
                  src={integration.picture || '/no-picture.jpg'}
                  className={clsx(
                    'rounded-full min-w-[26px]',
                    isBrandMark(integration.identifier) &&
                      locked &&
                      'opacity-50'
                  )}
                  alt={integration.identifier}
                  width={26}
                  height={26}
                  onError={(e) => {
                    e.currentTarget.src = '/no-picture.jpg';
                    e.currentTarget.srcset = '/no-picture.jpg';
                  }}
                />
                <PlatformIcon
                  identifier={integration.identifier}
                  size={12}
                  inactive={locked}
                  className={clsx(
                    !isBrandMark(integration.identifier) &&
                      'absolute z-10 bottom-[6px] end-[6px]'
                  )}
                  iconClassName="min-w-[12px] min-h-[12px] rounded-[3px]"
                  markClassName="bg-btnSimple"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        className={clsx(hasScroll ? 'h-[55px]' : 'h-[40px]', 'mobile:hidden')}
      />
    </>
  );
};

export const IsGlobal: FC<{ id: string }> = ({ id }) => {
  const t = useT();
  const { isInternal } = useLaunchStore(
    useShallow((state) => ({
      isInternal: !!state.internal.find((p) => p.integration.id === id),
    }))
  );

  if (!isInternal) {
    return null;
  }

  return (
    <div
      data-tooltip-id="tooltip"
      data-tooltip-content={t(
        'no_longer_global_mode',
        'No longer in global mode'
      )}
      className="w-[8px] h-[8px] bg-btnPrimary -top-[1px] -end-[3px] absolute rounded-full"
    />
  );
};
