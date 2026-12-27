import i18next from '@gitroom/react/translation/i18next';
import { areYouSure } from '@gitroom/frontend/components/layout/new-modal';

export const deleteDialog = async (
  message: string,
  confirmButton?: string,
  title?: string,
  cancelButton?: string,
  destructive?: boolean
) => {
  return areYouSure({
    title: title || i18next.t('are_you_sure', 'Are you sure?'),
    description: message,
    approveLabel:
      confirmButton || i18next.t('delete', 'Delete'),
    cancelLabel: cancelButton || i18next.t('cancel', 'Cancel'),
    // with no other wording the question is about deleting
    destructive: destructive ?? !confirmButton,
  });
};
