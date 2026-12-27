export const dynamic = 'force-dynamic';
import { Metadata } from 'next';
import { AnalyticsReport } from '@gitroom/frontend/components/platform-analytics/analytics.report';
export const metadata: Metadata = {
  title: 'SocialFLy Report',
  description: '',
};
export default async function Index() {
  return <AnalyticsReport />;
}
