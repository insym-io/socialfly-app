export const dynamic = 'force-dynamic';
import { PagesComponent } from '@gitroom/frontend/components/pages/pages.component';
import { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'SocialFLy Pages',
  description: '',
};
export default async function Index() {
  return <PagesComponent />;
}
