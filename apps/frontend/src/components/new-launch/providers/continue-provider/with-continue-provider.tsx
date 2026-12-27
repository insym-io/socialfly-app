'use client';

import { FC, ReactNode, useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import clsx from 'clsx';
import { Button } from '@gitroom/react/form/button';
import { Tick } from '@gitroom/frontend/components/launches/delete.published';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useCustomProviderFunction } from '@gitroom/frontend/components/launches/helpers/use.custom.provider.function';

const SWR_OPTIONS = {
  refreshWhenHidden: false,
  refreshWhenOffline: false,
  revalidateOnFocus: false,
  revalidateIfStale: false,
  revalidateOnMount: true,
  revalidateOnReconnect: false,
  refreshInterval: 0,
};

export interface ContinueProviderProps {
  onSave: (data: any) => Promise<void>;
  existingId: string[];
  initialData?: any[];
  isSaving?: boolean;
  // Shows a "Back to Postiz" button in the empty state — used by the
  // full-page OAuth landing flow, which has no dialog to close
  onBack?: () => void;
  // Lets several pages be picked when the provider supports it: up to maxNew
  // pages that are not channels yet (no cap when undefined), while a page in
  // connectedIds is already a channel of the workspace (a reconnect) and
  // takes no slot. channelQuota only shows the plan's quota line, its used
  // counts the workspace's channels without the one this login holds.
  allowMultiple?: boolean;
  maxNew?: number;
  connectedIds?: string[];
  channelQuota?: { used: number; total: number };
}

export interface EmptyStateMessage {
  key: string;
  text: string;
}

export interface DisabledItemMessage {
  caption: EmptyStateMessage;
  tooltip: EmptyStateMessage;
}

export interface ContinueProviderConfig<TItem, TSelection> {
  endpoint: string;
  swrKey: string;
  titleKey: string;
  titleDefault: string;
  titleMultipleKey?: string;
  titleMultipleDefault?: string;
  emptyStateMessages: EmptyStateMessage[];
  // Returns why an item can't be selected (rendered muted with a caption
  // and an info tooltip), or undefined when it is selectable
  getDisabledMessage?: (item: TItem) => DisabledItemMessage | undefined;
  getSelectionValue: (item: TItem) => TSelection;
  transformSaveData: (selection: TSelection) => any;
  renderItem: (item: TItem, isSelected: boolean) => ReactNode;
  isSelected: (item: TItem, selection: TSelection | null) => boolean;
  getItemId: (item: TItem) => string;
  // Set for long lists: compact rows with a search field, instead of a grid
  getSearchText?: (item: TItem) => string;
  // the provider saves several pages of one login (multiAdd)
  multiple?: boolean;
}

export function withContinueProvider<TItem, TSelection>(
  config: ContinueProviderConfig<TItem, TSelection>
): FC<ContinueProviderProps> & { multiple: boolean } {
  const {
    endpoint,
    swrKey,
    titleKey,
    titleDefault,
    titleMultipleKey,
    titleMultipleDefault,
    emptyStateMessages,
    getDisabledMessage,
    getSelectionValue,
    transformSaveData,
    renderItem,
    isSelected,
    getItemId,
    getSearchText,
    multiple,
  } = config;

  const ContinueProviderComponent = (props: ContinueProviderProps) => {
    const {
      onSave,
      existingId,
      initialData,
      isSaving,
      onBack,
      allowMultiple,
      maxNew,
      connectedIds,
      channelQuota,
    } = props;
    const call = useCustomProviderFunction();
    const t = useT();
    const isMultiple = !!multiple && !!allowMultiple;
    const isNew = useCallback(
      (item: TItem) => !connectedIds?.includes(getItemId(item)),
      [connectedIds]
    );
    const [selections, setSelections] = useState<TSelection[]>([]);
    const itemSelected = useCallback(
      (item: TItem) => selections.some((value) => isSelected(item, value)),
      [selections]
    );

    const loadData = useCallback(async () => {
      // Skip fetch if initial data was provided
      if (initialData) {
        return initialData;
      }
      try {
        return await call.get(endpoint);
      } catch (e) {
        // Handle error silently
      }
    }, [initialData]);

    const { data, isLoading } = useSWR(
      initialData ? null : swrKey,
      loadData,
      SWR_OPTIONS
    );

    const resolvedData = initialData || (Array.isArray(data) ? data : []);

    const newSelected = useMemo(
      () =>
        (resolvedData as TItem[]).filter(
          (item) => itemSelected(item) && isNew(item)
        ).length,
      [resolvedData, itemSelected, isNew]
    );

    const handleSelect = useCallback(
      (item: TItem) => () => {
        if (!isMultiple) {
          setSelections([getSelectionValue(item)]);
          return;
        }
        setSelections((current) =>
          current.some((value) => isSelected(item, value))
            ? current.filter((value) => !isSelected(item, value))
            : isNew(item) && maxNew !== undefined && newSelected >= maxNew
            ? current
            : [...current, getSelectionValue(item)]
        );
      },
      [isMultiple, maxNew, newSelected, isNew]
    );

    const handleSave = useCallback(async () => {
      if (!selections.length) {
        return;
      }
      await onSave(
        isMultiple
          ? { pages: selections.map(transformSaveData) }
          : transformSaveData(selections[0])
      );
    }, [onSave, selections, isMultiple]);

    const filteredData = useMemo(() => {
      return (
        (resolvedData as TItem[])?.filter(
          (item) => !existingId.includes(getItemId(item))
        ) || []
      );
    }, [resolvedData, existingId]);

    const [search, setSearch] = useState('');
    const shownData = useMemo(() => {
      const words = search.trim().toLowerCase();
      return words && getSearchText
        ? filteredData.filter((item) =>
            getSearchText(item).toLowerCase().includes(words)
          )
        : filteredData;
    }, [filteredData, search]);

    const selectable = useMemo(
      () => shownData.filter((item) => !getDisabledMessage?.(item)),
      [shownData]
    );
    const allSelected =
      !!selectable.length && selectable.every((item) => itemSelected(item));

    // Works on what the search shows, and never goes over the plan's limit
    const toggleAll = useCallback(() => {
      if (allSelected) {
        setSelections((current) =>
          current.filter(
            (value) => !selectable.some((item) => isSelected(item, value))
          )
        );
        return;
      }
      let left = maxNew === undefined ? Infinity : maxNew - newSelected;
      const add = selectable.filter(
        (item) => !itemSelected(item) && (!isNew(item) || left-- > 0)
      );
      setSelections((current) => [...current, ...add.map(getSelectionValue)]);
    }, [allSelected, selectable, itemSelected, isNew, maxNew, newSelected]);

    const hasDisabled = useMemo(
      () => filteredData.some((item) => !!getDisabledMessage?.(item)),
      [filteredData]
    );

    if (!isLoading && !resolvedData?.length) {
      return (
        <div className="text-center flex flex-col justify-center items-center text-[15px] leading-[1.5] py-[32px] text-balance">
          {emptyStateMessages.map((msg, index) => (
            <span key={msg.key}>
              {t(msg.key, msg.text)}
              {index < emptyStateMessages.length - 1 && (
                <>
                  <br />
                  <br />
                </>
              )}
            </span>
          ))}
          {!!onBack && (
            <div className="mt-[24px]">
              <Button type="button" onClick={onBack}>
                {t('back_to_postiz', 'Back to SocialFLy')}
              </Button>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-[20px]">
        {/* the full page has this as its own title */}
        {!onBack && (
          <div className="text-[15px] font-[600]">
            {isMultiple && titleMultipleKey
              ? t(titleMultipleKey, titleMultipleDefault!)
              : t(titleKey, titleDefault)}
          </div>
        )}
        {isMultiple && !!channelQuota && channelQuota.total < 10000 && (
          <div className="flex justify-between text-[14px]">
            <span>
              {t(
                'existing_channels_plan_quota',
                'Existing Channels / Plan Channel Quota'
              )}
            </span>
            <span>
              {channelQuota.used + newSelected} / {channelQuota.total}
            </span>
          </div>
        )}
        {!!getSearchText && filteredData.length > 6 && (
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('search_pages', 'Search Pages')}
            aria-label={t('search_pages', 'Search Pages')}
            className="h-[44px] w-full rounded-[10px] border border-newTableBorder focus:border-btnPrimary bg-newBgColorInner px-[14px] text-[14px] outline-none"
          />
        )}
        {!!getSearchText && isMultiple && selectable.length > 1 && (
          <button
            type="button"
            role="checkbox"
            aria-checked={allSelected}
            className="self-start h-[40px] flex items-center gap-[10px] px-[11px] rounded-[10px] text-[14px] font-[600] hover:bg-boxHover"
            onClick={toggleAll}
          >
            <Tick checked={allSelected} />
            {t('select_all', 'Select all')} ({selectable.length})
          </button>
        )}
        {!!getSearchText && !shownData.length && !isLoading && (
          <div className="text-center py-[20px] text-[14px]">
            {t('no_page_found', 'No Page with this name')}
          </div>
        )}
        <div
          className={clsx(
            'select-none cursor-pointer',
            getSearchText
              ? 'flex flex-col gap-[6px] max-h-[calc(100dvh-460px)] min-h-[200px] pe-[4px] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner'
              : 'grid grid-cols-3 justify-items-center gap-[10px]'
          )}
        >
          {shownData.map((item) => {
            const disabled = getDisabledMessage?.(item);
            const selected = itemSelected(item);
            const full =
              isMultiple &&
              !selected &&
              isNew(item) &&
              maxNew !== undefined &&
              newSelected >= maxNew;
            return (
              <div
                key={getItemId(item)}
                className={clsx(
                  'flex w-full gap-[12px] border p-[10px] rounded-[12px] text-[14px] font-[500] transition-colors',
                  getSearchText
                    ? 'items-center text-start shrink-0'
                    : 'flex-col text-center',
                  disabled || full
                    ? 'opacity-50 cursor-not-allowed'
                    : 'hover:bg-boxHover',
                  selected
                    ? 'border-btnPrimary bg-boxFocused text-textItemFocused'
                    : 'border-newTableBorder'
                )}
                role={isMultiple ? 'checkbox' : 'radio'}
                aria-checked={selected}
                aria-disabled={!!disabled || full}
                tabIndex={disabled || full ? -1 : 0}
                onKeyDown={(e) => {
                  if (
                    (e.key === 'Enter' || e.key === ' ') &&
                    e.target === e.currentTarget
                  ) {
                    e.preventDefault();
                    if (!disabled && !full) {
                      handleSelect(item)();
                    }
                  }
                }}
                onClick={disabled || full ? undefined : handleSelect(item)}
                {...(full
                  ? {
                      'data-tooltip-id': 'tooltip',
                      'data-tooltip-place': 'bottom',
                      'data-tooltip-content': t(
                        'no_channels_left_in_plan',
                        'There are no channels left in your plan for another page'
                      ),
                    }
                  : {})}
              >
                {!!getSearchText && <Tick checked={selected} />}
                {renderItem(item, selected)}
                {!!getSearchText && !!connectedIds && !isNew(item) && (
                  <span className="shrink-0 text-[12px] text-textItemBlur">
                    {t('page_connected', 'Connected')}
                  </span>
                )}
                {!!disabled && (
                  <div className="flex items-center justify-center gap-[6px] text-[12px]">
                    <span>
                      {t(disabled.caption.key, disabled.caption.text)}
                    </span>
                    <button
                      type="button"
                      className="cursor-pointer"
                      data-tooltip-id="tooltip"
                      data-tooltip-place="bottom"
                      data-tooltip-content={t(
                        disabled.tooltip.key,
                        disabled.tooltip.text
                      )}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="12" y1="16" x2="12" y2="12" />
                        <line x1="12" y1="8" x2="12.01" y2="8" />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex gap-[10px]">
          <Button
            className="!h-[46px]"
            disabled={!selections.length || isSaving}
            loading={isSaving}
            onClick={handleSave}
          >
            {!getSearchText
              ? t('save', 'Save')
              : selections.length > 1
              ? t('pages_connect_many', 'Connect {{count}} Pages', {
                  count: selections.length,
                })
              : t('pages_connect_one', 'Connect Page')}
          </Button>
          {!!onBack && hasDisabled && (
            <Button type="button" secondary={true} className="!h-[46px]" onClick={onBack}>
              {t('back_to_postiz', 'Back to SocialFLy')}
            </Button>
          )}
        </div>
      </div>
    );
  };

  // read by the hosts, which word their own texts for several pages
  return Object.assign(ContinueProviderComponent, { multiple: !!multiple });
}
