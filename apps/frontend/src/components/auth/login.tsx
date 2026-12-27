'use client';

import {
  AuthHeader,
  authLink,
} from '@gitroom/frontend/components/auth/auth.header';
import { useForm, SubmitHandler, FormProvider } from 'react-hook-form';
import { useFetch } from '@gitroom/helpers/utils/custom.fetch';
import Link from 'next/link';
import { Button } from '@gitroom/react/form/button';
import { Input } from '@gitroom/react/form/input';
import { useMemo, useState } from 'react';
import { classValidatorResolver } from '@hookform/resolvers/class-validator';
import { LoginUserDto } from '@gitroom/nestjs-libraries/dtos/auth/login.user.dto';
import { GithubProvider } from '@gitroom/frontend/components/auth/providers/github.provider';
import { OauthProvider } from '@gitroom/frontend/components/auth/providers/oauth.provider';
import { GoogleProvider } from '@gitroom/frontend/components/auth/providers/google.provider';
import { AppleProvider } from '@gitroom/frontend/components/auth/providers/apple.provider';
import { useVariables } from '@gitroom/react/helpers/variable.context';
import { FarcasterProvider } from '@gitroom/frontend/components/auth/providers/farcaster.provider';
import WalletProvider from '@gitroom/frontend/components/auth/providers/wallet.provider';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
type Inputs = {
  email: string;
  password: string;
  providerToken: '';
  provider: 'LOCAL';
};
export function Login() {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [notActivated, setNotActivated] = useState(false);
  const {
    isGeneral,
    neynarClientId,
    appleClientId,
    billingEnabled,
    genericOauth,
  } = useVariables();
  const resolver = useMemo(() => {
    return classValidatorResolver(LoginUserDto);
  }, []);
  const form = useForm<Inputs>({
    resolver,
    defaultValues: {
      providerToken: '',
      provider: 'LOCAL',
    },
  });
  const fetchData = useFetch();
  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setLoading(true);
    setNotActivated(false);
    const login = await fetchData('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        provider: 'LOCAL',
      }),
    });
    if (login.status === 400) {
      const errorMessage = await login.text();
      if (errorMessage === 'User is not activated') {
        setNotActivated(true);
      } else {
        form.setError('email', {
          message: errorMessage,
        });
      }
      setLoading(false);
    }
  };
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <AuthHeader title={t('sign_in_to_socialfly', 'Sign in to SocialFLy')} />
        <Input
          label="Email"
          translationKey="label_email"
          {...form.register('email')}
          type="email"
          autoComplete="email"
          className="!h-[48px]"
        />
        <Input
          label="Password"
          translationKey="label_password"
          labelEnd={
            <Link
              href="/auth/forgot"
              className="text-[13px] text-textItemBlur hover:text-newTextColor"
            >
              {t('forgot_password_question', 'Forgot password?')}
            </Link>
          }
          {...form.register('password')}
          type="password"
          autoComplete="current-password"
          className="!h-[48px]"
        />
        {notActivated && (
          <div className="border border-newTableBorder bg-newTableHeader rounded-[12px] p-[14px] mb-[16px] text-[14px]">
            <p className="mb-[6px]">
              {t(
                'account_not_activated',
                'Your account is not activated yet. Please check your email for the activation link.'
              )}
            </p>
            <Link href="/auth/activate" className={authLink}>
              {t('resend_activation_email', 'Resend Activation Email')}
            </Link>
          </div>
        )}
        <Button type="submit" className="w-full !h-[48px]" loading={loading}>
          {t('sign_in_1', 'Sign in')}
        </Button>
        <p className="mt-[24px] text-center text-[14px] text-textItemBlur">
          {t('new_to_socialfly', 'New to SocialFLy?')}{' '}
          <Link href="/auth" className={authLink}>
            {t('create_an_account', 'Create an account')}
          </Link>
        </p>
      </form>
    </FormProvider>
  );
}
