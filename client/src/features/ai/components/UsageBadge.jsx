// "Aaj ki AI requests: 12 / 50". 80% par peela, poori hone par laal. usage = server ka /ai/usage ka jawab.

import Badge from '../../../components/ui/Badge.jsx';

export function isLimitReached(usage) {
  if (!usage) return false;
  return usage.user.used >= usage.user.limit || usage.org.used >= usage.org.limit;
}

export default function UsageBadge({ usage }) {
  if (!usage) return null;
  const { used, limit } = usage.user;
  const tone = isLimitReached(usage) ? 'red' : used >= limit * 0.8 ? 'yellow' : 'green';
  return (
    <Badge tone={tone}>
      AI requests today: {used} / {limit}
    </Badge>
  );
}
