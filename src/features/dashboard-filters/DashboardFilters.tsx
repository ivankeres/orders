import { Input, Segmented } from '@/shared/ui';
import { t } from '@/shared/i18n';
import type { PeriodKind } from '@/shared/lib/metrics';

export interface FiltersValue {
  kind: PeriodKind;
  from: string;
  to: string;
}
const KINDS: PeriodKind[] = ['today', 'week', 'month', 'quarter', 'year', 'custom'];

export function DashboardFilters({
  value,
  onChange,
}: {
  value: FiltersValue;
  onChange: (v: FiltersValue) => void;
}) {
  return (
    <div className="stack">
      <Segmented
        label={t('dash.period')}
        value={value.kind}
        onChange={(kind) => onChange({ ...value, kind })}
        options={KINDS.map((k) => ({ value: k, label: t(`period.${k}`) }))}
      />
      {value.kind === 'custom' && (
        <div className="row">
          <div className="grow">
            <Input
              type="date"
              label={t('dash.from')}
              value={value.from}
              max={value.to || undefined}
              onChange={(e) => onChange({ ...value, from: e.target.value })}
            />
          </div>
          <div className="grow">
            <Input
              type="date"
              label={t('dash.to')}
              value={value.to}
              min={value.from || undefined}
              onChange={(e) => onChange({ ...value, to: e.target.value })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
