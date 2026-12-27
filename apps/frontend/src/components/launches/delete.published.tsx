'use client';

import { FC, useCallback, useMemo, useState } from 'react';
import clsx from 'clsx';
import striptags from 'striptags';
import { Button } from '@gitroom/react/form/button';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import { useToaster } from '@gitroom/react/toaster/toaster';
import { deleteDialog } from '@gitroom/react/helpers/delete.dialog';

// Only posts the backend can delete on the network itself
export const canDeletePublished = (post: any) =>
  post.state === 'PUBLISHED' &&
  !post.intervalInDays &&
  !!post.releaseId &&
  post.releaseId !== 'missing' &&
  post.integration?.providerIdentifier === 'facebook';

const textOf = (post: any) =>
  striptags(post.content || '').replace(/&nbsp;/g, ' ').trim() || '(no text)';

export const useDeletePublished = (posts: any[], reload: () => void) => {
  const t = useT();
  const fetch = useFetch();
  const toaster = useToaster();
  const [selecting, setSelecting] = useState(false);
  const [groups, setGroups] = useState<string[]>([]);
  const [progress, setProgress] = useState<string>();
  const [failed, setFailed] = useState<{ text: string; error: string }[]>([]);

  const deletable = useMemo(() => posts.filter(canDeletePublished), [posts]);
  // a post that left the page (other filter, reload) is never deleted unseen
  const selected = useMemo(
    () => deletable.filter((post) => groups.includes(post.group)),
    [deletable, groups]
  );

  const toggle = useCallback(
    (group: string) =>
      setGroups((current) =>
        current.includes(group)
          ? current.filter((p) => p !== group)
          : [...current, group]
      ),
    []
  );

  const cancel = useCallback(() => {
    setSelecting(false);
    setGroups([]);
    setFailed([]);
  }, []);

  const remove = useCallback(async () => {
    const list = selected;
    if (
      !list.length ||
      !(await deleteDialog(
        (
          <div className="flex flex-col gap-[12px]">
            <div>
              {t(
                'delete_published_explanation',
                'These posts are deleted from the Facebook Page itself, with their comments, reactions and statistics. This cannot be undone.'
              )}
            </div>
            <div className="flex flex-col gap-[6px] max-h-[240px] overflow-y-auto text-[13px]">
              {list.map((post) => (
                <div key={post.group} className="flex gap-[8px]">
                  <b className="shrink-0">{post.integration.name}</b>
                  <span className="truncate">{textOf(post)}</span>
                </div>
              ))}
            </div>
          </div>
        ) as any,
        `${t('delete_from_facebook', 'Delete from Facebook')} (${list.length})`,
        undefined,
        undefined,
        true
      ))
    ) {
      return;
    }

    const errors: { text: string; error: string }[] = [];
    let done = 0;
    for (const [index, post] of list.entries()) {
      setProgress(`${index + 1} / ${list.length}`);
      let result: { deleted: boolean; error?: string; stop?: boolean };
      try {
        const response = await fetch(`/posts/${post.group}/published`, {
          method: 'DELETE',
        });
        result = response.ok
          ? await response.json()
          : { deleted: false, stop: true, error: `Error ${response.status}` };
      } catch (err) {
        result = { deleted: false, stop: true, error: 'No answer' };
      }

      if (result.deleted) {
        done++;
        continue;
      }
      errors.push({ text: textOf(post), error: result.error || '' });
      if (result.stop) {
        const rest = list.length - index - 1;
        if (rest) {
          errors.push({
            text: `${rest} ${t('more_posts', 'more')}`,
            error: t('stopped_not_tried', 'Stopped, not tried'),
          });
        }
        break;
      }
    }

    setProgress(undefined);
    setGroups([]);
    setFailed(errors);
    if (!errors.length) {
      setSelecting(false);
    }
    toaster.show(
      `${t('deleted_from_facebook', 'Deleted from Facebook')}: ${done} / ${
        list.length
      }`,
      errors.length ? 'warning' : 'success'
    );
    reload();
  }, [selected, reload, t]);

  return {
    selecting,
    setSelecting,
    deletable,
    selected,
    setGroups,
    toggle,
    cancel,
    remove,
    progress,
    failed,
  };
};

export const Tick: FC<{ checked: boolean }> = ({ checked }) => (
  <span
    aria-hidden={true}
    className={clsx(
      'shrink-0 w-[20px] h-[20px] rounded-[6px] border flex items-center justify-center text-[13px] text-white',
      checked ? 'bg-forth border-transparent' : 'border-[#8a8a8a]'
    )}
  >
    {checked ? '✓' : ''}
  </span>
);

export const DeletePublishedBar: FC<{
  state: ReturnType<typeof useDeletePublished>;
}> = ({ state }) => {
  const t = useT();
  const { deletable, selected, selecting, progress, failed } = state;
  if (!deletable.length && !failed.length) {
    return null;
  }
  const all = selected.length === deletable.length;

  return (
    <div className="flex flex-col gap-[8px] px-[10px] pt-[4px] pb-[8px]">
      <div className="flex flex-wrap items-center justify-end gap-[8px] min-h-[36px]">
        {!selecting ? (
          <Button
            secondary={true}
            className="!h-[36px]"
            onClick={() => state.setSelecting(true)}
          >
            {t('select_posts', 'Select posts')}
          </Button>
        ) : (
          <>
            <button
              type="button"
              disabled={!!progress}
              className="flex items-center gap-[8px] me-auto text-[14px]"
              onClick={() =>
                state.setGroups(all ? [] : deletable.map((p) => p.group))
              }
            >
              <Tick checked={all && !!deletable.length} />
              {t('select_all_on_this_page', 'Select all on this page')} (
              {deletable.length})
            </button>
            <Button
              secondary={true}
              className="!h-[36px]"
              disabled={!!progress}
              onClick={state.cancel}
            >
              {t('cancel', 'Cancel')}
            </Button>
            <Button
              className="!h-[36px] !bg-[#d02c20] !text-white"
              disabled={!selected.length || !!progress}
              onClick={state.remove}
            >
              {progress
                ? `${t('deleting', 'Deleting')} ${progress}`
                : `${t('delete_from_facebook', 'Delete from Facebook')} (${
                    selected.length
                  })`}
            </Button>
          </>
        )}
      </div>
      {!!failed.length && (
        <div
          role="alert"
          className="border border-bad rounded-[10px] p-[10px] text-[13px] flex flex-col gap-[4px]"
        >
          <b>{t('not_deleted', 'Not deleted')}</b>
          {failed.map((item, index) => (
            <div key={index} className="flex gap-[8px]">
              <span className="truncate max-w-[50%] shrink-0">{item.text}</span>
              <span>{item.error}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
