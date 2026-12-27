import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { UseFormReturn, useWatch } from 'react-hook-form';
import { useLaunchStore } from '@gitroom/frontend/components/new-launch/store';
import { useShallow } from 'zustand/react/shallow';

// The options of several Pages are set once. Every Page keeps its own form, as
// the server wants it. While all Pages are in view only the first one's
// options show, and what is changed there is written to the others.
const forms = new Map<string, UseFormReturn<any>>();
const useOptions = create<Record<string, string>>(() => ({}));

// what a Page would publish with, without the empty fields
const signature = (values: any) =>
  JSON.stringify(
    Object.entries(values || {})
      .filter(
        ([name, value]) =>
          value && !(name === 'post_type' && value === 'post')
      )
      .sort(([a], [b]) => a.localeCompare(b))
  );

const write = (form: UseFormReturn<any>, name: string, value: any) =>
  form.setValue(name, value, { shouldDirty: true, shouldValidate: true });

export const useSharedSettings = (
  id: string,
  form: UseFormReturn<any>,
  enabled: boolean
) => {
  const { all, isGlobal } = useLaunchStore(
    useShallow((state) => ({
      all: state.selectedIntegrations,
      isGlobal: state.current === 'global',
    }))
  );
  const same = useMemo(() => {
    const identifier = all.find((p) => p.integration.id === id)?.integration
      .identifier;
    return enabled
      ? all.filter((p) => p.integration.identifier === identifier)
      : [];
  }, [all, enabled, id]);
  const shared = isGlobal && same.length > 1;
  const first = same[0]?.integration.id;
  const leads = shared && first === id;
  const others = same
    .map((p) => p.integration.id)
    .filter((p) => p !== id)
    .join();

  const values = useWatch({ control: form.control, disabled: !enabled });
  const own = enabled ? signature(values) : '';
  useEffect(() => {
    if (enabled) {
      useOptions.setState({ [id]: own });
    }
  }, [enabled, id, own]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    forms.set(id, form);
    // a Page added later starts with the options the others already have
    const source = first && first !== id ? forms.get(first) : undefined;
    const mine = same.find((p) => p.integration.id === id);
    if (shared && source && !Object.keys(mine?.settings || {}).length) {
      Object.entries(source.getValues()).forEach(([name, value]) =>
        write(form, name, value)
      );
    }
    return () => {
      forms.delete(id);
    };
  }, []);

  useEffect(() => {
    if (!leads) {
      return;
    }
    const { unsubscribe } = form.watch((now, { name }) => {
      if (!name) {
        return;
      }
      for (const other of others.split(',')) {
        const target = forms.get(other);
        if (target) {
          write(target, name, form.getValues(name));
        }
      }
    });
    return unsubscribe;
  }, [leads, others, form]);

  const options = useOptions();
  return {
    shared,
    leads,
    total: same.length,
    different: leads
      ? same
          .filter(
            (p) =>
              options[p.integration.id] !== undefined &&
              options[p.integration.id] !== options[id]
          )
          .map((p) => p.integration.name)
      : [],
  };
};
