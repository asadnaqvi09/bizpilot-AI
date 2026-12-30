// Reports ki tareekh ki range. Din business ke timezone ka hota hai (Organization settings), device ka nahi:
// server bhi isi tarah YYYY-MM-DD le kar business ke din ke hisaab se hisaab karta hai.

// Is timezone mein aaj ki tareekh: '2026-12-29'
export function todayIn(timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date());
}

// '2026-12-29' + (-6) -> '2026-12-23' (timezone se azad, sirf calendar ka hisaab)
export function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function diffDays(from, to) {
  const toUtc = (text) => {
    const [year, month, day] = text.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

export const DEFAULT_PRESET = 'last30';

export const PRESETS = [
  { value: 'today', label: 'Today' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'last30', label: 'Last 30 days' },
  { value: 'last90', label: 'Last 90 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'lastMonth', label: 'Last month' },
  { value: 'custom', label: 'Custom range' },
];

// preset ka naam -> { fromDate, toDate }
export function presetRange(preset, timeZone) {
  const today = todayIn(timeZone);
  const monthStart = `${today.slice(0, 7)}-01`;
  switch (preset) {
    case 'today':
      return { fromDate: today, toDate: today };
    case 'last7':
      return { fromDate: addDays(today, -6), toDate: today };
    case 'last90':
      return { fromDate: addDays(today, -89), toDate: today };
    case 'thisMonth':
      return { fromDate: monthStart, toDate: today };
    case 'lastMonth': {
      const lastDay = addDays(monthStart, -1);
      return { fromDate: `${lastDay.slice(0, 7)}-01`, toDate: lastDay };
    }
    default:
      return { fromDate: addDays(today, -29), toDate: today };
  }
}

// Custom range ghalat ho to wajah (khali string = theek). Server ki hadd: 1 se 366 din.
export function rangeProblem({ fromDate, toDate }) {
  if (!fromDate || !toDate) return 'Choose both dates.';
  if (fromDate > toDate) return 'The start date must be on or before the end date.';
  if (diffDays(fromDate, toDate) + 1 > 366) return 'Choose a range of one year or less.';
  return '';
}
