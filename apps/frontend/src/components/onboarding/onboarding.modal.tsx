'use client';

import React, { FC, useCallback, useMemo, useState } from 'react';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import useSWR from 'swr';
import { Button } from '@gitroom/react/form/button';
import { CheckmarkIcon } from '@gitroom/frontend/components/ui/icons';
import { orderBy } from 'lodash';
import clsx from 'clsx';
import SafeImage from '@gitroom/react/helpers/safe.image';
import {
  isBrandMark,
  PlatformIcon,
} from '@gitroom/frontend/components/ui/platform.icon.component';
import { AddProviderComponent } from '@gitroom/frontend/components/launches/add.provider.component';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
import { useModals } from '@gitroom/frontend/components/layout/new-modal';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import {
  AnyMcpClient,
  CopyButton,
  getMcpConfig,
  isChatOnlyMcpClient,
  isSelfHosted,
  McpAuth,
  McpClient,
  mcpClients,
  mcpConnectorUrls,
} from '@gitroom/frontend/components/public-api/public.component';
import { McpClientIcon } from '@gitroom/frontend/components/public-api/mcp.client.icons';

interface OnboardingModalProps {
  onClose: () => void;
}

export const OnboardingModal: FC<OnboardingModalProps> = ({ onClose }) => {
  const [step, setStep] = useState(1);
  const modals = useModals();
  const t = useT();

  const steps = useMemo(
    () => [
      t('connect_channels', 'Connect Channels'),
      t('connect_agents', 'Connect Agents'),
    ],
    [t]
  );

  return (
    <div className="w-full min-h-full flex-1 flex flex-col bg-newBgColor text-newTextColor">
      <style>{`#support-discord {display: none}`}</style>
      <header className="flex items-center gap-[16px] h-[72px] px-[24px] mobile:h-[60px] mobile:px-[16px]">
        <div className="flex-1">
          <img
            src="/brand.svg"
            width="36"
            height="36"
            alt="SocialFLy"
            className="rounded-[10px]"
          />
        </div>
        <ol className="flex gap-[6px]">
          {steps.map((label, index) => (
            <li
              key={label}
              aria-label={label}
              aria-current={step === index + 1 ? 'step' : undefined}
              className={clsx(
                'w-[36px] h-[4px] rounded-full transition-colors',
                step > index ? 'bg-btnPrimary' : 'bg-textItemBlur opacity-30'
              )}
            />
          ))}
        </ol>
        <div className="flex-1 flex justify-end">
          <button
            type="button"
            aria-label={t('close', 'Close')}
            onClick={modals.closeAll}
            className="w-[40px] h-[40px] rounded-[10px] flex items-center justify-center text-textItemBlur hover:text-newTextColor hover:bg-boxHover transition-colors"
          >
            <svg
              width="18"
              height="18"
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
      </header>
      {step === 1 && <OnboardingStep1 onNext={() => setStep(2)} />}
      {step === 2 && (
        <OnboardingStep2 onBack={() => setStep(1)} onNext={onClose} />
      )}
    </div>
  );
};

// One step: a centered column, with its buttons always in sight at the bottom
const StepLayout: FC<{
  title: string;
  description: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}> = ({ title, description, children, footer }) => (
  <>
    <div className="flex-1 w-full max-w-[640px] mx-auto px-[24px] mobile:px-[16px] pt-[40px] mobile:pt-[20px] pb-[32px] flex flex-col gap-[28px]">
      <div className="text-center">
        <h2 className="text-[28px] mobile:text-[24px] leading-[1.2] font-[700] tracking-[-0.02em] text-balance">
          {title}
        </h2>
        <p className="mt-[8px] text-[15px] leading-[1.5] text-textItemBlur text-balance">
          {description}
        </p>
      </div>
      {children}
    </div>
    <div className="sticky bottom-0 bg-newBgColor border-t border-newTableBorder">
      <div className="max-w-[640px] mx-auto px-[24px] mobile:px-[16px] py-[14px] flex items-center justify-end gap-[8px]">
        {footer}
      </div>
    </div>
  </>
);

const OnboardingStep1: FC<{ onNext: () => void }> = ({ onNext }) => {
  const fetch = useFetch();
  const t = useT();

  const getIntegrations = useCallback(async () => {
    return (await fetch('/integrations')).json();
  }, []);

  const load = useCallback(async (path: string) => {
    const list = (await (await fetch(path)).json()).integrations;
    return list;
  }, []);

  const { data: integrations } = useSWR('/integrations/list', load, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    revalidateIfStale: false,
    revalidateOnMount: true,
    refreshWhenHidden: false,
    refreshWhenOffline: false,
    fallbackData: [],
  });

  const sortedIntegrations = useMemo(() => {
    return orderBy(
      integrations,
      ['type', 'disabled', 'identifier'],
      ['desc', 'asc', 'asc']
    );
  }, [integrations]);

  const { data } = useSWR('get-all-integrations-onboarding', getIntegrations);

  const connected = sortedIntegrations.length;

  return (
    <StepLayout
      title={t('connect_your_channels', 'Connect Your Channels')}
      description={t(
        'connect_social_media_to_start',
        'Connect your social media accounts to start scheduling posts'
      )}
      footer={
        <Button
          onClick={onNext}
          secondary={!connected}
          className="!h-[46px] !px-[24px] mobile:flex-1"
        >
          {connected
            ? t('continue', 'Continue')
            : t('continue_without_channels', 'Continue without channels')}
        </Button>
      }
    >
      {connected > 0 && (
        <div>
          <div className="text-[14px] font-[600] mb-[10px]">
            {t('connected_channels', 'Connected Channels')} ({connected})
          </div>
          <div className="border border-newTableBorder rounded-[14px] divide-y divide-newTableBorder bg-newBgColorInner max-h-[300px] overflow-y-auto scrollbar scrollbar-thumb-newColColor scrollbar-track-newBgColorInner">
            {sortedIntegrations.map((integration: any) => (
              <div
                key={integration.id}
                className="flex items-center gap-[12px] px-[16px] h-[60px]"
              >
                {/* a brand mark is bigger than this avatar: it sits next to
                    it (see isBrandMark) */}
                <div
                  className={clsx(
                    'relative shrink-0',
                    isBrandMark(integration.identifier)
                      ? 'flex items-center gap-[8px]'
                      : 'w-[34px] h-[34px]'
                  )}
                >
                  <SafeImage
                    src={integration.picture}
                    className="rounded-[9px]"
                    alt=""
                    width={34}
                    height={34}
                  />
                  <PlatformIcon
                    identifier={integration.identifier}
                    size={16}
                    channel={integration.internalId}
                    className={clsx(
                      !isBrandMark(integration.identifier) &&
                        'absolute -bottom-[4px] -end-[4px]'
                    )}
                    iconClassName="rounded-full border border-newBgColorInner"
                  />
                </div>
                <span className="flex-1 min-w-0 truncate text-[14px] font-[600]">
                  {integration.name}
                </span>
                <CheckmarkIcon className="text-ok" />
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="text-[14px] font-[600] mb-[10px]">
          {t('click_channel_to_add', 'Click a channel to add it')}
        </div>
        {data && (
          <AddProviderComponent
            invite={false}
            social={data.social || []}
            article={data.article || []}
            onboarding={true}
          />
        )}
      </div>
    </StepLayout>
  );
};

const onboardingAgents = [
  'Claude',
  'ChatGPT',
  'Claude Code',
  'Cursor',
  'Codex',
  'Grok Bot',
] as const;

type OnboardingAgent = (typeof onboardingAgents)[number];

// Every other MCP client, grouped under one tab with its own picker
const otherTab = 'Other agents' as const;
const otherAgents = mcpClients.filter(
  (client) => !(onboardingAgents as readonly string[]).includes(client)
);

// Not an agent, a tab showing the raw API key for people integrating by hand
const apiTab = 'API' as const;
type OnboardingTab = OnboardingAgent | typeof otherTab | typeof apiTab;

const OnboardingStep2: FC<{ onBack: () => void; onNext: () => void }> = ({
  onBack,
  onNext,
}) => {
  const t = useT();
  const user = useUser();
  const { backendUrl, mcpUrl, billingEnabled } = useVariables();
  const [tab, setTab] = useState<OnboardingTab>('Claude');
  const [otherAgent, setOtherAgent] = useState<McpClient>(otherAgents[0]);
  // The client the cards describe: the tab itself, or the pick inside "Other agents"
  const agent: AnyMcpClient | typeof apiTab =
    tab === otherTab ? otherAgent : tab;
  const [auth, setAuth] = useState<McpAuth>('oauth');
  const [revealed, setRevealed] = useState(false);
  const mcpBase = mcpUrl || backendUrl;
  const apiKey = user?.publicApi || '';
  const available = !!apiKey && !!user?.tier?.public_api;
  // the official connectors work for self-hosted installs too
  const officialConnectors: boolean = false;

  const { config, hint } =
    agent === apiTab
      ? { config: '', hint: '' }
      : getMcpConfig(agent, auth, mcpBase, apiKey);

  const maskedConfig =
    revealed || auth === 'oauth' || !apiKey
      ? config
      : config.replace(
          new RegExp(apiKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'),
          '*'.repeat(apiKey.length)
        );

  const connector =
    agent === 'Claude' && officialConnectors
      ? {
          href: mcpConnectorUrls.Claude,
          label: t('add_to_claude', 'Add to Claude'),
        }
      : agent === 'ChatGPT' && officialConnectors
      ? {
          href: mcpConnectorUrls.ChatGPT,
          label: t('add_to_chatgpt', 'Add to ChatGPT'),
        }
      : agent === 'Cursor' && officialConnectors
      ? {
          href: mcpConnectorUrls.Cursor,
          label: t('add_to_cursor', 'Add to Cursor'),
        }
      : agent === 'Grok Bot' && officialConnectors
      ? {
          href: mcpConnectorUrls['Grok Bot'],
          label: t('add_to_grok_bot', 'Add to Grok Bot'),
        }
      : null;

  const maskedApiKey = revealed ? apiKey : '*'.repeat(apiKey.length);

  const chatSection = (
    <div className="bg-newBgColorInner rounded-[14px] border border-newTableBorder overflow-hidden">
      <div className="bg-newBgColorInner px-[20px] py-[14px] border-b border-newTableBorder">
        <div className="text-[15px] font-[600]">{t('chat', 'Chat')}</div>
        <div className="text-[13px] text-textItemBlur mt-[2px]">
          {t(
            'chat_onboarding_description',
            'No MCP or CLI settings needed. Paste this into the chat, the agent installs the SocialFLy CLI and asks you for your API key.'
          )}
        </div>
      </div>
      <div className="p-[20px] flex flex-col gap-[16px]">
        <div className="flex flex-col gap-[8px]">
          <pre className="bg-newBgColorInner border border-newTableBorder rounded-[8px] p-[12px] text-[12px] whitespace-pre-wrap break-all overflow-x-auto leading-[1.5]">
            {config}
          </pre>
          <div className="flex gap-[8px]">
            <CopyButton text={config} label={t('copy', 'Copy')} />
          </div>
        </div>
        <div className="flex flex-col gap-[8px]">
          <div className="text-[13px] font-[600] text-textItemBlur">
            {t('api_key', 'API Key')}
          </div>
          <pre className="bg-newBgColorInner border border-newTableBorder rounded-[8px] p-[12px] text-[12px] whitespace-pre-wrap break-all overflow-x-auto leading-[1.5]">
            {maskedApiKey}
          </pre>
          <div className="flex gap-[8px]">
            <button
              type="button"
              onClick={() => setRevealed(!revealed)}
              className="cursor-pointer px-[16px] h-[36px] bg-btnSimple hover:bg-boxHover transition-colors rounded-[8px] text-[13px] font-[600] flex items-center gap-[6px]"
            >
              {revealed ? t('hide', 'Hide') : t('reveal', 'Reveal')}
            </button>
            <CopyButton text={apiKey} label={t('copy', 'Copy')} />
          </div>
        </div>
      </div>
    </div>
  );

  const apiSection = (
    <>
      <div className="bg-newBgColorInner rounded-[14px] border border-newTableBorder overflow-hidden">
        <div className="bg-newBgColorInner px-[20px] py-[14px] border-b border-newTableBorder">
          <div className="text-[15px] font-[600]">
            {t('api_key', 'API Key')}
          </div>
          <div className="text-[13px] text-textItemBlur mt-[2px]">
            {t(
              'api_key_onboarding_description',
              'Send it as the Authorization header on every request'
            )}
          </div>
        </div>
        <div className="p-[20px] flex flex-col gap-[8px]">
          <pre className="bg-newBgColorInner border border-newTableBorder rounded-[8px] p-[12px] text-[12px] whitespace-pre-wrap break-all overflow-x-auto leading-[1.5]">
            {maskedApiKey}
          </pre>
          <div className="flex gap-[8px]">
            <button
              type="button"
              onClick={() => setRevealed(!revealed)}
              className="cursor-pointer px-[16px] h-[36px] bg-btnSimple hover:bg-boxHover transition-colors rounded-[8px] text-[13px] font-[600] flex items-center gap-[6px]"
            >
              {revealed ? t('hide', 'Hide') : t('reveal', 'Reveal')}
            </button>
            <CopyButton text={apiKey} label={t('copy', 'Copy')} />
          </div>
        </div>
      </div>
    </>
  );

  const connectorSection = connector && (
    <div className="bg-newBgColorInner rounded-[14px] border border-newTableBorder px-[20px] py-[14px] flex items-center justify-between gap-[12px]">
      <div>
        <div className="text-[15px] font-[600]">
          {t('connector', 'Connector')}
        </div>
        <div className="text-[13px] text-textItemBlur mt-[2px]">
          {isSelfHosted
            ? t(
                'connector_self_hosted_description',
                'The official connector works with self-hosted SocialFLy too. When asked to sign in, choose "Use self-hosted" and enter {{url}} with your API key.',
                { url: mcpBase, interpolation: { escapeValue: false } }
              )
            : t(
                'connector_onboarding_description',
                'The fastest way: add SocialFLy with one click, you will be asked to sign in'
              )}
        </div>
      </div>
      <a
        className="cursor-pointer px-[24px] h-[44px] bg-btnPrimary hover:bg-[#174ad1] text-white transition-colors rounded-[8px] text-[14px] font-[600] flex items-center gap-[8px] shrink-0"
        href={connector.href}
        target="_blank"
      >
        <McpClientIcon client={agent} size={18} />
        {connector.label}
      </a>
    </div>
  );

  const mcpSection = (
    <div className="bg-newBgColorInner rounded-[14px] border border-newTableBorder overflow-hidden flex flex-col">
      <div className="bg-newBgColorInner px-[20px] py-[14px] border-b border-newTableBorder">
        <div className="text-[15px] font-[600]">{t('mcp', 'MCP')}</div>
        <div className="text-[13px] text-textItemBlur mt-[2px]">
          {t(
            'mcp_onboarding_description',
            'Give your agent SocialFLy tools to create, schedule and manage posts'
          )}
        </div>
      </div>
      <div className="p-[20px] flex flex-col gap-[16px] flex-1">
        <div className="flex flex-col gap-[6px]">
          <div className="text-[13px] font-[600] text-textItemBlur">
            {t('auth_method', 'Authentication')}
          </div>
          <div className="flex flex-wrap gap-[6px]">
            {(['oauth', 'apikey'] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={clsx(
                  'cursor-pointer px-[14px] h-[36px] text-[13px] font-[500] rounded-[8px] transition-colors',
                  auth === m
                    ? 'bg-btnPrimary text-white'
                    : 'bg-btnSimple text-textItemBlur hover:bg-boxHover hover:text-textColor'
                )}
                onClick={() => setAuth(m)}
              >
                {m === 'oauth'
                  ? t(
                      'sign_in_no_api_key',
                      'Sign in with SocialFLy (no API key)'
                    )
                  : t('api_key', 'API Key')}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-[8px]">
          <div className="text-[12px] text-textItemBlur font-[500]">
            {hint}
            {auth === 'oauth' &&
              ` ${t(
                'oauth_sign_in_hint',
                'Your agent will open a browser window to sign in to SocialFLy.'
              )}`}
          </div>
          <pre className="bg-newBgColorInner border border-newTableBorder rounded-[8px] p-[12px] text-[12px] whitespace-pre-wrap break-all overflow-x-auto leading-[1.5]">
            {maskedConfig}
          </pre>
          <div className="flex gap-[8px]">
            {auth === 'apikey' && (
              <button
                type="button"
                onClick={() => setRevealed(!revealed)}
                className="cursor-pointer px-[16px] h-[36px] bg-btnSimple hover:bg-boxHover transition-colors rounded-[8px] text-[13px] font-[600] flex items-center gap-[6px]"
              >
                {revealed ? t('hide', 'Hide') : t('reveal', 'Reveal')}
              </button>
            )}
            <CopyButton text={config} label={t('copy', 'Copy')} />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <StepLayout
      title={t('connect_your_ai_agent', 'Connect Your AI Agent')}
      description={t(
        'agent_step_optional',
        'Optional. Let the assistant you already use write and schedule posts here. You can do this later in Settings.'
      )}
      footer={
        <>
          <Button
            onClick={onBack}
            secondary={true}
            className="!h-[46px] !px-[24px]"
          >
            {t('back', 'Back')}
          </Button>
          <Button
            onClick={onNext}
            className="!h-[46px] !px-[24px] mobile:flex-1"
          >
            {t('go_to_calendar', 'Go to the calendar')}
          </Button>
        </>
      }
    >
      {available ? (
        <div className="flex flex-col gap-[16px]">
          <div className="flex flex-wrap gap-[6px]">
            {[
              ...onboardingAgents.filter((item) => item !== 'Grok Bot'),
              otherTab,
              apiTab,
            ].map((item) => (
              <button
                key={item}
                type="button"
                className={clsx(
                  'cursor-pointer px-[14px] h-[36px] text-[13px] font-[500] rounded-[8px] transition-colors flex items-center gap-[8px]',
                  tab === item
                    ? 'bg-btnPrimary text-white'
                    : item === apiTab
                    ? 'bg-btnSimple text-textItemBlur hover:bg-boxHover hover:text-newTextColor'
                    : 'bg-btnSimple text-textItemBlur hover:bg-boxHover hover:text-textColor'
                )}
                onClick={() => setTab(item)}
              >
                <McpClientIcon client={item} />
                {item}
              </button>
            ))}
          </div>
          {tab === otherTab && (
            <div className="flex flex-wrap gap-[6px]">
              {otherAgents.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={clsx(
                    'cursor-pointer px-[12px] h-[32px] text-[12px] font-[500] rounded-[8px] transition-colors flex items-center gap-[6px]',
                    otherAgent === item
                      ? 'bg-btnPrimary text-white'
                      : 'bg-btnSimple text-textItemBlur hover:bg-boxHover hover:text-textColor'
                  )}
                  onClick={() => setOtherAgent(item)}
                >
                  <McpClientIcon client={item} size={14} />
                  {item}
                </button>
              ))}
            </div>
          )}

          {agent === apiTab ? (
            apiSection
          ) : isChatOnlyMcpClient(agent) ? (
            <>
              {connectorSection}
              {chatSection}
            </>
          ) : (
            <>
              {connectorSection}
              {mcpSection}
            </>
          )}
        </div>
      ) : (
        <div className="bg-newTableHeader rounded-[8px] p-[16px] text-[14px] text-textItemBlur text-center">
          {t(
            'agent_access_unavailable',
            'Agent access is not available for your current plan or role. You can set it up later under Settings > Agents / Dev.'
          )}
        </div>
      )}
    </StepLayout>
  );
};
