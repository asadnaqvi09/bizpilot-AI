// Alerts ka tool: "koi masla hai?" jaise sawal ka jawab. Sirf 'anomaly:read' wale role ko nazar aata hai.

import { z } from 'zod';
import { describeAnomaly } from '../../modules/anomalies/anomaly.describe.js';
import { getOpenAnomalies } from '../../modules/anomalies/anomaly.service.js';
import { limitInput } from './utils.tools.js';

export const anomalyTools = [
  {
    name: 'get_open_alerts',
    description:
      'Open alerts about unusual activity: many voided sales by one user, a sudden cost price change, or a day with much lower sales than usual. These are warnings to review, not proof of a problem.',
    permission: 'anomaly:read',
    input: z.object({ limit: limitInput(20, 10) }),
    async handler({ orgId }, { limit }) {
      const alerts = await getOpenAnomalies(orgId, limit);
      return {
        openAlerts: alerts.length,
        alerts: alerts.map((alert) => ({
          severity: alert.severity,
          day: alert.day,
          title: alert.title,
          detail: describeAnomaly(alert),
        })),
      };
    },
  },
];
