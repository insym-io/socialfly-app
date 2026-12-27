'use client';

import { useCallback, useMemo } from 'react';
import { create } from 'zustand';
import { sortBy } from 'lodash';
import { useUser } from '@gitroom/frontend/components/layout/user.context';
import { useIntegrationList } from '@gitroom/frontend/components/launches/helpers/use.integration.list';

// The group chosen in the top bar, by workspace: the calendar, the statistics
// and the Pages screen all follow it, and it is still there tomorrow.
const useSavedGroups = create<Record<string, string>>(() => ({}));
const key = (workspace: string) => `group-${workspace}`;
const read = (workspace: string) => {
  try {
    return localStorage.getItem(key(workspace)) || '';
  } catch {
    return '';
  }
};

export interface PageGroup {
  id: string;
  name: string;
  total: number;
}

export const useGroup = () => {
  const workspace = useUser()?.orgId || '';
  const saved = useSavedGroups((state) => state[workspace]);
  const { data: integrations } = useIntegrationList();

  const groups = useMemo(() => {
    const all = new Map<string, PageGroup>();
    for (const { customer } of integrations || []) {
      if (!customer?.id) {
        continue;
      }
      const group = all.get(customer.id);
      if (group) {
        group.total++;
      } else {
        all.set(customer.id, {
          id: customer.id,
          name: customer.name || '',
          total: 1,
        });
      }
    }
    return sortBy([...all.values()], (p) => p.name.toLowerCase());
  }, [integrations]);

  // a group whose last Page left is no longer a choice
  const chosen = saved ?? read(workspace);
  const current = groups.find((p) => p.id === chosen);

  const setGroup = useCallback(
    (id: string) => {
      try {
        localStorage.setItem(key(workspace), id);
      } catch {
        // the choice then lasts until the page is closed
      }
      useSavedGroups.setState({ [workspace]: id });
    },
    [workspace]
  );

  return { group: current?.id || '', current, groups, setGroup };
};
