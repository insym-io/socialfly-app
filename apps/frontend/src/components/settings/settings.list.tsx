import { FC, ReactNode } from 'react';
import clsx from 'clsx';
import { Button } from '@gitroom/react/form/button';
import { useT } from '@gitroom/react/translation/get.transation.service.client';

// A settings tab that is a list of things: title and "add" on top, one row
// per thing, and a sentence instead of an empty box when there is nothing yet
export const SettingsList: FC<{
  title: ReactNode;
  description: ReactNode;
  addLabel?: string;
  onAdd?: () => void;
  empty?: string;
  children?: ReactNode[];
}> = ({ title, description, addLabel, onAdd, empty, children }) => {
  return (
    <div className="flex flex-col">
      <div className="flex items-start justify-between gap-[16px] mobile:flex-col">
        <div className="min-w-0">
          <h3 className="text-[20px] font-[700] tracking-[-0.01em]">{title}</h3>
          <div className="text-[14px] leading-[1.5] text-textItemBlur mt-[4px] max-w-[64ch] text-pretty">
            {description}
          </div>
        </div>
        {!!onAdd && (
          <Button onClick={onAdd} className="shrink-0 mobile:w-full">
            {addLabel}
          </Button>
        )}
      </div>
      <div className="my-[20px] border border-newTableBorder rounded-[14px] divide-y divide-newTableBorder">
        {children?.length ? (
          children
        ) : (
          <div className="px-[20px] py-[36px] text-center text-[14px] text-textItemBlur">
            {empty}
          </div>
        )}
      </div>
    </div>
  );
};

export const SettingsRow: FC<{
  title: ReactNode;
  detail?: ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  deleteLabel?: string;
  children?: ReactNode;
}> = ({ title, detail, onEdit, onDelete, deleteLabel, children }) => {
  const t = useT();
  const action =
    'h-[36px] px-[12px] rounded-[8px] text-[13px] font-[600] transition-colors';
  return (
    <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px] min-h-[68px] px-[20px] mobile:px-[16px] py-[12px]">
      <div className="flex-1 min-w-[160px]">
        <div className="text-[14px] font-[600] truncate">{title}</div>
        {!!detail && (
          <div className="mt-[2px] text-[13px] text-textItemBlur truncate">
            {detail}
          </div>
        )}
      </div>
      <div className="flex items-center gap-[4px] me-[-8px]">
        {children}
        {!!onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className={clsx(action, 'text-newTextColor hover:bg-boxHover')}
          >
            {t('edit', 'Edit')}
          </button>
        )}
        {!!onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className={clsx(
              action,
              'text-textItemBlur hover:text-bad hover:bg-boxHover'
            )}
          >
            {deleteLabel || t('delete', 'Delete')}
          </button>
        )}
      </div>
    </div>
  );
};
