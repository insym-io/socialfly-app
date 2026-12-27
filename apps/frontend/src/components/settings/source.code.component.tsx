import { useT } from '@gitroom/react/translation/get.transation.service.client';

// AGPL-3.0, section 13: who uses the app over the network is offered its source
export const SourceCodeComponent = () => {
  const t = useT();
  return (
    <p className="pb-[8px] text-[13px] text-textItemBlur">
      {t('open_source_note', 'SocialFLy is free software under AGPL-3.0.')}{' '}
      <a
        className="underline hover:text-newTextColor"
        href="https://github.com/insym-io/socialfly-app/tree/socialfly"
        target="_blank"
        rel="noreferrer"
      >
        {t('source_code', 'Source code')}
      </a>
    </p>
  );
};
