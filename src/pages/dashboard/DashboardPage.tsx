import { useState } from 'react';
import { Card, EmptyState, Segmented } from '@/shared/ui';
import { t } from '@/shared/i18n';
import { fmtNum } from '@/shared/lib/format';
import {
  avgLeadDays,
  buildSeries,
  calcMetrics,
  countNewClients,
  pct,
  periodRange,
  samePeriodLastYear,
  topClients,
  topPeriods,
  topProducts,
  type GroupBy,
  type TopRow,
} from '@/shared/lib/metrics';
import { useData } from '@/store/stores';
import { useMoney } from '@/entities/settings/model';
import { DashboardFilters, type FiltersValue } from '@/features/dashboard-filters/DashboardFilters';
import { BarChart } from '@/widgets/charts/BarChart';
import styles from '../pages.module.css';

function Delta({ cur, prev }: { cur: number; prev: number }) {
  const d = pct(cur, prev);
  if (d === null) return <span className="muted">{t('dash.noPrev')}</span>;
  if (d === 0) return <span className="muted">● 0%</span>;
  return (
    <span className={d > 0 ? styles.up : styles.down} data-testid="delta">
      {d > 0 ? '▲' : '▼'} {fmtNum(Math.abs(d))}%
    </span>
  );
}

function Top({ title, rows, fmt }: { title: string; rows: TopRow[]; fmt: (n: number) => string }) {
  return (
    <Card>
      <h3 style={{ marginTop: 0, fontSize: 16 }}>{title}</h3>
      {rows.length === 0 ? (
        <span className="muted">{t('dash.noData')}</span>
      ) : (
        <ol>
          {rows.map((r) => (
            <li key={r.key}>
              <span>{r.label}</span>
              <b>{fmt(r.value)}</b>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const { orders, products, clients } = useData();
  const money = useMoney();
  const [f, setF] = useState<FiltersValue>({ kind: 'month', from: '', to: '' });
  const [group, setGroup] = useState<GroupBy>('month');
  const range = periodRange(f.kind, new Date(), f);
  const prevRange = samePeriodLastYear(range);
  const cur = calcMetrics(orders, products, range),
    prev = calcMetrics(orders, products, prevRange);
  const series = buildSeries(orders, products, range, group);
  const lead = avgLeadDays(orders, range);
  const newClients = countNewClients(clients, range),
    newClientsPrev = countNewClients(clients, prevRange);
  const kpis = [
    {
      k: 'revenue',
      label: t('dash.revenue'),
      v: money(cur.revenue),
      c: cur.revenue,
      p: prev.revenue,
    },
    { k: 'count', label: t('dash.count'), v: fmtNum(cur.count), c: cur.count, p: prev.count },
    { k: 'units', label: t('dash.units'), v: fmtNum(cur.units), c: cur.units, p: prev.units },
    { k: 'avg', label: t('dash.avg'), v: money(cur.avg), c: cur.avg, p: prev.avg },
    { k: 'profit', label: t('dash.profit'), v: money(cur.profit), c: cur.profit, p: prev.profit },
  ];
  return (
    <div className="stack">
      <DashboardFilters value={f} onChange={setF} />
      <div className={styles.cards}>
        {kpis.map((x) => (
          <Card key={x.k} className={styles.kpi} data-testid={`kpi-${x.k}`}>
            <span className="muted">{x.label}</span>
            <span className={styles.kpiV}>{x.v}</span>
            <Delta cur={x.c} prev={x.p} />
          </Card>
        ))}
        <Card className={styles.kpi} data-testid="kpi-unpaid">
          <span className="muted">{t('dash.unpaid')}</span>
          <span className={styles.kpiV}>{money(cur.unpaid)}</span>
        </Card>
      </div>
      <Card className="stack">
        <div className="row">
          <h3 className="grow" style={{ margin: 0, fontSize: 16 }}>
            {t('dash.sales')}
          </h3>
          <Segmented<GroupBy>
            label={t('dash.group')}
            value={group}
            onChange={setGroup}
            options={[
              { value: 'month', label: t('group.month') },
              { value: 'quarter', label: t('group.quarter') },
              { value: 'year', label: t('group.year') },
            ]}
          />
        </div>
        {orders.length === 0 ? (
          <EmptyState title={t('dash.noData')} />
        ) : (
          <BarChart labels={series.labels} values={series.values} label={t('dash.sales')} />
        )}
      </Card>
      <div className={styles.tops}>
        <Top title={t('dash.topMonths')} rows={topPeriods(orders, products, 'month')} fmt={money} />
        <Top title={t('dash.topYears')} rows={topPeriods(orders, products, 'year')} fmt={money} />
        <Top
          title={t('dash.topProducts')}
          rows={topProducts(orders)}
          fmt={(n) => `${fmtNum(n)} ${t('dash.pcs')}`}
        />
        <Top
          title={t('dash.topClients')}
          rows={topClients(orders, products, clients)}
          fmt={money}
        />
      </div>
      <div className={styles.cards}>
        <Card className={styles.kpi}>
          <span className="muted">{t('dash.leadTime')}</span>
          <span className={styles.kpiV}>
            {lead === null ? '—' : `${fmtNum(lead)} ${t('dash.days')}`}
          </span>
        </Card>
        <Card className={styles.kpi}>
          <span className="muted">{t('dash.newClients')}</span>
          <span className={styles.kpiV}>{fmtNum(newClients)}</span>
          <Delta cur={newClients} prev={newClientsPrev} />
        </Card>
      </div>
    </div>
  );
}
