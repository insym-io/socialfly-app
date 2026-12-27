import { continueAsNew, proxyActivities, sleep } from '@temporalio/workflow';
import type { IntegrationsActivity } from '@gitroom/orchestrator/activities/integrations.activity';

const { collectNumbers } = proxyActivities<IntegrationsActivity>({
  startToCloseTimeout: '20 minute',
  retry: {
    maximumAttempts: 3,
    backoffCoefficient: 1,
    initialInterval: '2 minutes',
  },
});

// Daily: the numbers of every connected Page, a few Pages an activity
export async function collectNumbersWorkflow() {
  try {
    let after: string | null = null;
    do {
      after = await collectNumbers(after || undefined);
    } while (after);
  } catch (err) {
    /** a failed day is tried again the next day **/
  }

  await sleep('1 day');
  return await continueAsNew<typeof collectNumbersWorkflow>();
}
