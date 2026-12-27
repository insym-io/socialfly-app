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
import { ForgotPasswordDto } from '@gitroom/nestjs-libraries/dtos/auth/forgot.password.dto';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
type Inputs = {
  email: string;
};
export function Forgot() {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [state, setState] = useState(false);
  const resolver = useMemo(() => {
    return classValidatorResolver(ForgotPasswordDto);
  }, []);
  const form = useForm<Inputs>({
    resolver,
  });
  const fetchData = useFetch();
  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setLoading(true);
    await fetchData('/auth/forgot', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        provider: 'LOCAL',
      }),
    });
    setState(true);
    setLoading(false);
  };
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {!state ? (
          <>
            <AuthHeader title={t('reset_your_password', 'Reset your password')}>
              {t(
                'reset_password_explanation',
                'Enter your email and we will send you a link to choose a new one.'
              )}
            </AuthHeader>
            <Input
              label="Email"
              translationKey="label_email"
              {...form.register('email')}
              type="email"
              autoComplete="email"
              className="!h-[48px]"
            />
            <Button
              type="submit"
              className="w-full !h-[48px]"
              loading={loading}
            >
              {t('send_reset_link', 'Send the link')}
            </Button>
          </>
        ) : (
          <AuthHeader title={t('check_your_email', 'Check your email')}>
            {t(
              'reset_link_on_its_way',
              'If there is an account for this address, a link to choose a new password is on its way.'
            )}
          </AuthHeader>
        )}
        <p className="mt-[24px] text-center text-[14px]">
          <Link href="/auth/login" className={authLink}>
            {t('back_to_sign_in', 'Back to sign in')}
          </Link>
        </p>
      </form>
    </FormProvider>
  );
}
