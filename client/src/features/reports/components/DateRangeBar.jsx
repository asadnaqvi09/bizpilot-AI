// Reports ki tareekh chunne ki patti: preset (Last 30 days ...) ya custom (do tareekhein).
// Din business ke timezone ke hain. Custom ghalat ho to neeche wajah dikhti hai.

import Input from '../../../components/ui/Input.jsx';
import Select from '../../../components/ui/Select.jsx';
import { PRESETS } from '../../../lib/reportRange.js';

export default function DateRangeBar({ preset, onPresetChange, custom, onCustomChange, problem }) {
  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="w-48">
          <Select label="Period" value={preset} onChange={(event) => onPresetChange(event.target.value)}>
            {PRESETS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        {preset === 'custom' && (
          <>
            <div className="w-44">
              <Input
                label="From"
                type="date"
                value={custom.fromDate}
                onChange={(event) => onCustomChange({ ...custom, fromDate: event.target.value })}
              />
            </div>
            <div className="w-44">
              <Input
                label="To"
                type="date"
                value={custom.toDate}
                onChange={(event) => onCustomChange({ ...custom, toDate: event.target.value })}
              />
            </div>
          </>
        )}
      </div>
      {problem && <p className="mt-3 text-sm text-red-600">{problem}</p>}
    </div>
  );
}
