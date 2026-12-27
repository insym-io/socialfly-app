import Link from 'next/link';
import {
  AuthHeader,
  authLink,
} from '@gitroom/frontend/components/auth/auth.header';

export default async function LoginRequiredPage() {
  return (
    <AuthHeader title="Sign in first">
      The wizard writes API code for your own account.{' '}
      <Link href="/auth/login" className={authLink}>
        Sign in
      </Link>
    </AuthHeader>
  );
}
