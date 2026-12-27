import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { aiEnabled } from '@gitroom/nestjs-libraries/database/prisma/subscriptions/pricing';
import { Agent } from '@gitroom/frontend/components/agents/agent';
export const metadata: Metadata = {
  title: 'SocialFLy - Agent',
  description: 'agents',
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!aiEnabled) {
    return redirect('/launches');
  }
  return <Agent>{children}</Agent>;
}
