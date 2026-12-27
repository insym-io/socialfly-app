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
import { ForgotReturnPasswordDto } from '@gitroom/nestjs-libraries/dtos/auth/forgot-return.password.dto';
import { useT } from '@gitroom/react/translation/get.transation.service.client';
type Inputs = {
  password: string;
  repeatPassword: string;
  token: string;
};
export function ForgotReturn({ token }: { token: string }) {
  const [loading, setLoading] = useState(false);
  const t = useT();
  const [state, setState] = useState(false);
  const resolver = useMemo(() => {
    return classValidatorResolver(ForgotReturnPasswordDto);
  }, []);
  const form = useForm<Inputs>({
    resolver,
    mode: 'onChange',
    defaultValues: {
      token,
    },
  });
  const fetchData = useFetch();
  const onSubmit: SubmitHandler<Inputs> = async (data) => {
    setLoading(true);
    const { reset } = await (
      await fetchData('/auth/forgot-return', {
        method: 'POST',
        body: JSON.stringify({
          ...data,
        }),
      })
    ).json();
    setState(true);
    if (!reset) {
      form.setError('password', {
        type: 'manual',
        message: t(
          'password_reset_link_expired',
          'Your password reset link has expired. Please try again.'
        ),
      });
      return false;
    }
    setLoading(false);
  };
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        {!state ? (
          <>
            <AuthHeader
              title={t('choose_a_new_password', 'Choose a new password')}
            />
            <Input
              label="New Password"
              translationKey="label_new_password"
              {...form.register('password')}
              type="password"
              autoComplete="new-password"
              className="!h-[48px]"
            />
            <Input
              label="Repeat Password"
              translationKey="label_repeat_password"
              {...form.register('repeatPassword')}
              type="password"
              autoComplete="new-password"
              className="!h-[48px]"
            />
            <Button
              type="submit"
              className="w-full !h-[48px]"
              loading={loading}
            >
              {t('change_password', 'Change Password')}
            </Button>
          </>
        ) : (
          <AuthHeader title={t('password_changed', 'Password changed')}>
            {t(
              'sign_in_with_new_password',
              'You can now sign in with your new password.'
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
