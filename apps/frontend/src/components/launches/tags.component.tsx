'use client';

import { FC, useCallback, useMemo, useState } from 'react';
import { ReactTags } from 'react-tag-autocomplete';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { Input } from '@gitroom/react/form/input';
import { Button } from '@gitroom/react/form/button';
import { uniqBy } from 'lodash';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useClickOutside } from '@mantine/hooks';
import clsx from 'clsx';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import {
  TagIcon,
  DropdownArrowIcon,
  PlusIcon,
  CheckmarkIcon,
  PencilIcon,
} from '@gitroom/frontend/components/ui/icons';

export const TagsComponent: FC<{
  name: string;
  label: string;
  initial: any[];
  list?: boolean;
  onChange: (event: {
    target: {
      value: any[];
      name: string;
    };
  }) => void;
}> = (props) => {
  const fetch = useFetch();

  const loadTags = useCallback(async () => {
    return (await fetch('/posts/tags')).json();
  }, []);

  const { data, isLoading, mutate } = useSWR('load-tags', loadTags);

  if (isLoading) {
    return null;
  }

  return <TagsComponentInner {...props} allTags={data} mutate={mutate} />;
};

export const TagsComponentInner: FC<{
  name: string;
  label: string;
  initial: any[];
  allTags: any;
  list?: boolean;
  mutate: () => Promise<any>;
  onChange: (event: {
    target: {
      value: any[];
      name: string;
    };
  }) => void;
}> = ({ initial, onChange, name, mutate, allTags: data, list }) => {
  const t = useT();
  const fetch = useFetch();
  const [isOpen, setIsOpen] = useState(false);
  const [allowClose, setAllowClose] = useState(true);
  const [tagValue, setTagValue] = useState<any[]>(
    (initial?.slice(0) || []).map((p: any) => {
      return data?.tags.find((a: any) => a.name === p.value) || p;
    })
  );
  const modals = useModals();

  const ref = useClickOutside(() => {
    if (!isOpen || !allowClose) {
      return;
    }
    setIsOpen(false);
  });

  const addTag = useCallback(async () => {
    const val: string | undefined = await new Promise((resolve) => {
      modals.openModal({
        title: t('add_new_tag', 'Add New Tag'),
        children: (close) => (
          <ShowModal tag="" close={close} resolve={resolve} />
        ),
      });
    });

    const newValues = await mutate();

    if (!val) {
      return;
    }

    const newTag = newValues.tags.find((p: any) => p.name === val);
    if (newTag) {
      const modify = [...tagValue, newTag];
      setTagValue(modify);
      onChange({
        target: {
          value: modify.map((p: any) => ({
            label: p.name,
            value: p.name,
          })),
          name,
        },
      });
    }
  }, [tagValue, name, onChange, mutate, modals, t]);

  const toggleTag = useCallback(
    (tag: any) => () => {
      const exists = !!tagValue.find((a) => a.id === tag.id);
      let modify = [];
      if (exists) {
        modify = tagValue.filter((a) => a.id !== tag.id);
      } else {
        modify = [...tagValue, tag];
      }
      setTagValue(modify);
      onChange({
        target: {
          value: modify.map((p: any) => ({
            label: p.name,
            value: p.name,
          })),
          name,
        },
      });
    },
    [tagValue, name, onChange]
  );

  const editTag = useCallback(
    async (tag: any, e: React.MouseEvent) => {
      setAllowClose(false);
      e.stopPropagation();
      try {
        const val: string | undefined = await new Promise((resolve) => {
          modals.openModal({
            title: t('edit_tag', 'Edit Tag'),
            onClose: () => resolve(undefined),
            children: (close) => (
              <ShowModal
                tag={tag.name}
                color={tag.color}
                id={tag.id}
                close={close}
                resolve={resolve}
              />
            ),
          });
        });

        const newValues = await mutate();

        if (val) {
          const updated = newValues.tags.find((p: any) => p.id === tag.id);
          if (updated && tagValue.find((a) => a.id === tag.id)) {
            const modify = tagValue.map((a) => (a.id === tag.id ? updated : a));
            setTagValue(modify);
            onChange({
              target: {
                value: modify.map((p: any) => ({
                  label: p.name,
                  value: p.name,
                })),
                name,
              },
            });
          }
        }
      } finally {
        setTimeout(() => {
          setAllowClose(true);
        }, 500);
      }
    },
    [tagValue, name, onChange, mutate, modals, t]
  );

  const deleteTag = useCallback(
    async (tag: any, e: React.MouseEvent) => {
      setAllowClose(false);
      e.stopPropagation();
      try {
        const confirmed: boolean = await new Promise((resolve) => {
          modals.openModal({
            title: t('delete_tag', 'Delete Tag'),
            children: (close) => (
              <ConfirmDeleteModal
                tagName={tag.name}
                close={close}
                resolve={resolve}
              />
            ),
          });
        });

        if (!confirmed) {
          return;
        }

        await fetch(`/posts/tags/${tag.id}`, {
          method: 'DELETE',
        });

        // Remove the tag from current selection if it was selected
        const modify = tagValue.filter((a) => a.id !== tag.id);
        if (modify.length !== tagValue.length) {
          setTagValue(modify);
          onChange({
            target: {
              value: modify.map((p: any) => ({
                label: p.name,
                value: p.name,
              })),
              name,
            },
          });
        }

        await mutate();
      } finally {
        setTimeout(() => {
          setAllowClose(true);
        }, 500);
      }
    },
    [tagValue, name, onChange, mutate, fetch, modals, t]
  );

  if (list) {
    return (
      <div className="flex flex-col gap-[12px]">
        {(data?.tags || []).map((p: any) => (
          <div
            onClick={toggleTag(p)}
            key={p.name}
            className="min-h-[40px] flex gap-[8px] items-center cursor-pointer select-none"
          >
            <div className="flex-1 flex min-w-0">
              <TagChip tag={p} />
            </div>
            <Check
              onChange={() => {}}
              value={!!tagValue.find((a) => a.id === p.id)}
            />
          </div>
        ))}
        <div
          onClick={addTag}
          className="cursor-pointer gap-[8px] flex w-full h-[44px] rounded-[8px] px-[16px] justify-center items-center bg-btnSimple text-btnText select-none"
        >
          <PlusIcon size={20} />
          <div className="text-[15px] font-[600]">
            {t('add_new_tag', 'Add New Tag')}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative select-none">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'h-[44px] px-[14px] rounded-[10px] border flex gap-[8px] items-center text-[14px] font-[600] whitespace-nowrap transition-colors hover:bg-boxHover',
          isOpen ? 'border-btnPrimary' : 'border-newTableBorder'
        )}
      >
        <TagIcon />
        {tagValue.length === 0 ? (
          <span>{t('tags', 'Tags')}</span>
        ) : (
          <>
            <TagChip tag={tagValue[0]} className="max-w-[140px]" />
            {tagValue.length > 1 && <span>+{tagValue.length - 1}</span>}
          </>
        )}
        <DropdownArrowIcon rotated={isOpen} />
      </button>
      {isOpen && (
        <div className="z-[300] absolute start-0 bottom-[calc(100%+8px)] bg-newBgColorInner text-newTextColor border border-newTableBorder rounded-[14px] shadow-menu p-[6px] flex flex-col w-[280px]">
          {!!data?.tags?.length && (
            <div className="flex flex-col max-h-[280px] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner">
              {data.tags.map((p: any) => {
                const selected = !!tagValue.find((a) => a.id === p.id);
                return (
                  <div
                    key={p.id}
                    className="flex items-center rounded-[8px] hover:bg-boxHover pe-[4px]"
                  >
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={toggleTag(p)}
                      className="flex-1 min-w-0 min-h-[40px] ps-[8px] flex gap-[10px] items-center text-start"
                    >
                      <Check onChange={() => {}} value={selected} />
                      <TagChip tag={p} />
                    </button>
                    <button
                      type="button"
                      aria-label={`${t('edit_tag', 'Edit Tag')}: ${p.name}`}
                      onClick={(e) => editTag(p, e)}
                      className="shrink-0 w-[32px] h-[32px] rounded-[8px] flex items-center justify-center text-textItemBlur hover:text-newTextColor"
                    >
                      <PencilIcon size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`${t('delete_tag', 'Delete Tag')}: ${p.name}`}
                      onClick={(e) => deleteTag(p, e)}
                      className="shrink-0 w-[32px] h-[32px] rounded-[8px] flex items-center justify-center text-textItemBlur hover:text-bad"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      >
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          <button
            type="button"
            onClick={addTag}
            className={clsx(
              'h-[40px] px-[10px] rounded-[8px] flex gap-[10px] items-center text-[14px] font-[600] hover:bg-boxHover',
              !!data?.tags?.length && 'mt-[4px]'
            )}
          >
            <PlusIcon />
            {t('add_new_tag', 'Add New Tag')}
          </button>
        </div>
      )}
    </div>
  );
};

// people can pick any color: a light one gets dark text
const isLight = (color?: string) => {
  const [r, g, b] = (color?.match(/[0-9a-f]{2}/gi) || []).map((p) =>
    parseInt(p, 16)
  );
  return r * 0.299 + g * 0.587 + b * 0.114 > 160;
};

const TagChip: FC<{
  tag: { name?: string; value?: string; color?: string };
  className?: string;
}> = ({ tag, className }) => (
  <span
    className={clsx(
      'min-w-0 truncate rounded-[6px] px-[8px] py-[3px] text-[13px] font-[600]',
      className
    )}
    style={{
      backgroundColor: tag.color || '#1f5eff',
      color: isLight(tag.color) ? '#0d1320' : '#ffffff',
    }}
  >
    {tag.name || tag.value}
  </span>
);

export const Check: FC<{
  value: boolean;
  onChange: (value: boolean) => void;
}> = ({ value, onChange }) => {
  return (
    <div
      onClick={() => onChange(!value)}
      className={clsx(
        'text-[10px] font-[500] text-center flex border rounded-[6px] min-w-[20px] min-h-[20px] w-[20px] h-[20px] justify-center items-center',
        value ? 'bg-btnPrimary border-btnPrimary' : 'border-textItemBlur/60'
      )}
    >
      {value ? <CheckmarkIcon className="text-white" /> : ''}
    </div>
  );
};
export const TagsComponentA: FC<{
  name: string;
  label: string;
  initial: any[];
  onChange: (event: {
    target: {
      value: any[];
      name: string;
    };
  }) => void;
}> = (props) => {
  const { onChange, name, initial } = props;
  const fetch = useFetch();
  const [tagValue, setTagValue] = useState<any[]>(initial?.slice(0) || []);
  const [suggestions, setSuggestions] = useState<string>('');
  const [showModal, setShowModal] = useState<any>(false);
  const loadTags = useCallback(async () => {
    return (await fetch('/posts/tags')).json();
  }, []);
  const { isLoading, data, mutate } = useSWR<{
    tags: {
      name: string;
      color: string;
    }[];
  }>('tags', loadTags, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
  });
  const onDelete = useCallback(
    (tagIndex: number) => {
      const modify = tagValue.filter((_, i) => i !== tagIndex);
      setTagValue(modify);
      onChange({
        target: {
          value: modify,
          name,
        },
      });
    },
    [tagValue]
  );
  const createNewTag = useCallback(
    async (newTag: any) => {
      const val = await new Promise((resolve) => {
        setShowModal({
          tag: newTag.value,
          resolve,
          close: () => setShowModal(false),
        });
      });
      setShowModal(false);
      mutate();
      return val;
    },
    [mutate]
  );
  const edit = useCallback(
    (tag: any) => async (e: any) => {
      e.stopPropagation();
      e.preventDefault();
      const val = await new Promise((resolve) => {
        setShowModal({
          tag: tag.name,
          color: tag.color,
          id: tag.id,
          resolve,
          close: () => setShowModal(false),
        });
      });
      setShowModal(false);
      mutate();
      const modify = tagValue.map((t) => {
        if (t.label === tag.name) {
          return {
            value: val,
            label: val,
          };
        }
        return t;
      });
      setTagValue(modify);
      onChange({
        target: {
          value: modify,
          name,
        },
      });
    },
    [tagValue, data]
  );
  const onAddition = useCallback(
    async (newTag: any) => {
      if (tagValue.length >= 3) {
        return;
      }
      const getTag = data?.tags?.find((f) => f.name === newTag.label)
        ? newTag.label
        : await createNewTag(newTag);
      const modify = [
        ...tagValue,
        {
          value: getTag,
          label: getTag,
        },
      ];
      setTagValue(modify);
      onChange({
        target: {
          value: modify,
          name,
        },
      });
    },
    [tagValue, data]
  );

  // useEffect(() => {
  //   const settings = getValues()[props.name];
  //   if (settings) {
  //     setTagValue(settings);
  //   }
  // }, []);

  const suggestionsArray = useMemo(() => {
    return uniqBy<{
      label: string;
      value: string;
    }>(
      [
        ...(data?.tags.map((p) => ({
          label: p.name,
          value: p.name,
        })) || []),
        ...tagValue,
        {
          label: suggestions,
          value: suggestions,
        },
      ].filter((f) => f.label),
      (o) => o.label
    );
  }, [suggestions, tagValue]);

  const t = useT();

  if (isLoading) {
    return null;
  }
  return (
    <>
      {showModal && <ShowModal {...showModal} />}
      <div className="flex-1 flex tags-top">
        <ReactTags
          placeholderText={t('add_a_tag', 'Add a tag')}
          suggestions={suggestionsArray}
          selected={tagValue}
          onAdd={onAddition}
          onInput={setSuggestions}
          onDelete={onDelete}
          renderTag={(tag) => {
            const findTag = data?.tags?.find((f) => f.name === tag.tag.label);
            const findIndex = tagValue.findIndex(
              (f) => f.label === tag.tag.label
            );
            return (
              <div
                className={`min-w-[50px] float-left ms-[4px] p-[3px] rounded-sm relative`}
                style={{
                  backgroundColor: findTag?.color,
                }}
              >
                <div
                  className="absolute -top-[5px] start-[10px] text-[12px] text-red-600 bg-white px-[3px] rounded-full"
                  onClick={edit(findTag)}
                >
                  {t('edit', 'Edit')}
                </div>
                <div
                  className="absolute -top-[5px] -start-[5px] text-[12px] text-red-600 bg-white px-[3px] rounded-full"
                  onClick={() => onDelete(findIndex)}
                >
                  X
                </div>
                <div className="text-white mix-blend-difference">
                  {tag.tag.label}
                </div>
              </div>
            );
          }}
        />
      </div>
    </>
  );
};
const ConfirmDeleteModal: FC<{
  tagName: string;
  close: () => void;
  resolve: (value: boolean) => void;
}> = ({ tagName, close, resolve }) => {
  const t = useT();

  return (
    <div className="flex flex-col gap-[16px]">
      <p className="text-[14px]">
        {t(
          'confirm_delete_tag',
          'Are you sure you want to delete the tag "{{tagName}}"?',
          { tagName }
        )}
      </p>
      <div className="flex gap-[8px] justify-end">
        <Button
          secondary={true}
          onClick={() => {
            resolve(false);
            close();
          }}
        >
          {t('cancel', 'Cancel')}
        </Button>
        <Button
          onClick={() => {
            resolve(true);
            close();
          }}
          className="!bg-[#d02c20] !text-white"
        >
          {t('delete', 'Delete')}
        </Button>
      </div>
    </div>
  );
};

const ShowModal: FC<{
  tag: string;
  color?: string;
  id?: string;
  close: () => void;
  resolve: (value: string) => void;
}> = (props) => {
  const t = useT();

  const { close, tag, resolve, color: theColor, id } = props;
  const fetch = useFetch();
  const [color, setColor] = useState<string>(theColor || tagColors[0]);
  const [tagName, setTagName] = useState<string>(tag);
  const save = useCallback(async () => {
    await fetch(id ? `/posts/tags/${id}` : '/posts/tags', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify({
        name: tagName.trim(),
        color,
      }),
    });
    resolve(tagName.trim());
    close();
  }, [tagName, color, id]);
  return (
    <div className="flex flex-col">
      <Input
        name="name"
        disableForm={true}
        label={t('tag_name', 'Name')}
        value={tagName}
        maxLength={40}
        onChange={(e) => setTagName(e.target.value)}
      />
      <div className="text-[14px] mb-[8px]">
        {t('label_tag_color', 'Tag Color')}
      </div>
      <div className="flex flex-wrap gap-[8px]">
        {tagColors.map((p) => (
          <button
            key={p}
            type="button"
            aria-label={p}
            aria-pressed={color.toLowerCase() === p}
            onClick={() => setColor(p)}
            className={clsx(
              'w-[36px] h-[36px] rounded-[10px] flex items-center justify-center text-[#fff]',
              color.toLowerCase() === p &&
                'outline outline-2 outline-offset-2 outline-btnPrimary'
            )}
            style={{ backgroundColor: p }}
          >
            {color.toLowerCase() === p && <CheckmarkIcon />}
          </button>
        ))}
        <label
          className={clsx(
            'relative h-[36px] px-[12px] rounded-[10px] border border-newTableBorder flex items-center gap-[8px] text-[13px] font-[600] cursor-pointer hover:bg-boxHover focus-within:border-btnPrimary',
            !tagColors.includes(color.toLowerCase()) && '!border-btnPrimary'
          )}
        >
          <span
            className="w-[16px] h-[16px] rounded-[5px]"
            style={{ backgroundColor: color }}
          />
          {t('other_color', 'Other')}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </label>
      </div>
      <Button
        onClick={save}
        disabled={!tagName.trim()}
        className="mt-[24px] self-end mobile:self-stretch"
      >
        {t('save', 'Save')}
      </Button>
    </div>
  );
};

// dark enough for the white name on them
const tagColors = [
  '#1f5eff',
  '#0f766e',
  '#2c6e49',
  '#a16207',
  '#b4532a',
  '#b42335',
  '#a8326e',
  '#7a4fa3',
];
