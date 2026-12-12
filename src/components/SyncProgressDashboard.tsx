import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  AlertCircle,
  CloudUpload,
} from 'lucide-react';
import { SyncLog } from '../types/models';
import { useAudioSync } from '../context/AudioSyncContext';

type ChartRangeDays = 7 | 14 | 30;
type ChartViewType = 'BAR_CHART' | 'AREA_CHART' | 'DONUT_RATIO';

interface DailyStat {
  dateFormatted: string;
  dayLabel: string;
  successCount: number;
  failedCount: number;
  totalAttempts: number;
  mbTransferred: number;
}

const SUCCESS_COLOR = '#10B981';
const FAILED_COLOR = '#EF4444';
const ACCENT_BLUE = '#3B82F6';

function computeDailyStats(logs: SyncLog[], days: number): DailyStat[] {
  const now = new Date();
  const dayMs = 86400000;
  const stats: DailyStat[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const target = new Date(now.getTime() - i * dayMs);
    const start = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const end = start + dayMs;

    const dayLogs = logs.filter((l) => l.timestamp >= start && l.timestamp < end);
    const successCount = dayLogs.filter((l) => l.status === 'SUCCESS').length;
    const failedCount = dayLogs.filter((l) => l.status === 'FAILED').length;

    const mbTransferred = Number((successCount * 8.5 + failedCount * 1.2).toFixed(1));
    stats.push({
      dateFormatted: target.toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      dayLabel: String(target.getDate()).padStart(2, '0'),
      successCount,
      failedCount,
      totalAttempts: successCount + failedCount,
      mbTransferred,
    });
  }
  return stats;
}

export const SyncProgressDashboard: React.FC<{
  onViewAllLogsClick?: () => void;
}> = ({ onViewAllLogsClick }) => {
  const { syncLogs, tr, isFr } = useAudioSync();
  const [rangeDays, setRangeDays] = useState<ChartRangeDays>(30);
  const [viewType, setViewType] = useState<ChartViewType>('BAR_CHART');

  const stats = useMemo(() => computeDailyStats(syncLogs, rangeDays), [syncLogs, rangeDays]);

  const totalSuccessful = useMemo(
    () => stats.reduce((acc, s) => acc + s.successCount, 0),
    [stats]
  );
  const totalFailed = useMemo(
    () => stats.reduce((acc, s) => acc + s.failedCount, 0),
    [stats]
  );
  const totalAttempts = totalSuccessful + totalFailed;
  const successRate = totalAttempts > 0 ? (totalSuccessful / totalAttempts) * 100 : 100;
  const totalMb = useMemo(
    () => stats.reduce((acc, s) => acc + s.mbTransferred, 0),
    [stats]
  );

  const donutData = [
    { name: tr('Réussis', 'Successful'), value: Math.max(1, totalSuccessful), color: SUCCESS_COLOR },
    { name: tr('Échecs', 'Failed'), value: totalFailed, color: FAILED_COLOR },
  ];

  return (
    <div className="rounded-2xl border border-[var(--ash-outline)]/40 bg-[var(--ash-surface)] p-4 sm:p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--ash-primary)]/15 flex items-center justify-center">
            <Activity className="w-5 h-5 text-[var(--ash-primary)]" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-[var(--ash-text-primary)]">
              {tr('Tableau de Bord Recharts', 'Recharts Sync Dashboard')}
            </h3>
            <p className="text-[11px] text-[var(--ash-text-secondary)]">
              {tr('Historique des 30 Derniers Jours', 'Last 30 Days Sync Telemetry')}
            </p>
          </div>
        </div>

        {/* Range Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--ash-surface-variant)]/60">
          {([7, 14, 30] as ChartRangeDays[]).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setRangeDays(d)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                rangeDays === d
                  ? 'bg-[var(--ash-primary)] text-slate-950'
                  : 'text-[var(--ash-text-secondary)] hover:text-[var(--ash-text-primary)]'
              }`}
            >
              {d} {isFr ? 'Jours' : 'Days'}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl p-3 border border-emerald-500/25 bg-emerald-500/10 text-center">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
          <div className="text-base font-extrabold text-emerald-400">
            {successRate.toFixed(1)}%
          </div>
          <div className="text-[10px] text-[var(--ash-text-secondary)] font-medium">
            {tr('Taux Réussite', 'Success Rate')}
          </div>
        </div>

        <div className="rounded-xl p-3 border border-emerald-500/25 bg-emerald-500/10 text-center">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
          <div className="text-base font-extrabold text-emerald-400">{totalSuccessful}</div>
          <div className="text-[10px] text-[var(--ash-text-secondary)] font-medium">
            {tr('Réussis', 'Successful')}
          </div>
        </div>

        <div className="rounded-xl p-3 border border-red-500/25 bg-red-500/10 text-center">
          <AlertCircle className="w-4 h-4 text-red-400 mx-auto mb-1" />
          <div className="text-base font-extrabold text-red-400">{totalFailed}</div>
          <div className="text-[10px] text-[var(--ash-text-secondary)] font-medium">
            {tr('Échecs', 'Failed')}
          </div>
        </div>

        <div className="rounded-xl p-3 border border-blue-500/25 bg-blue-500/10 text-center">
          <CloudUpload className="w-4 h-4 text-blue-400 mx-auto mb-1" />
          <div className="text-base font-extrabold text-blue-400">{totalMb.toFixed(1)} MB</div>
          <div className="text-[10px] text-[var(--ash-text-secondary)] font-medium">
            {tr('Données Sync', 'Transferred')}
          </div>
        </div>
      </div>

      {/* View Switcher & Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(
            [
              ['BAR_CHART', tr('Barres Recharts', 'Recharts Bars')],
              ['AREA_CHART', tr('Aire & Courbe', 'Area & Trend')],
              ['DONUT_RATIO', tr('Répartition', 'Ratio Donut')],
            ] as Array<[ChartViewType, string]>
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewType(mode)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                viewType === mode
                  ? 'border-[var(--ash-primary)]/50 bg-[var(--ash-primary)]/15 text-[var(--ash-primary)]'
                  : 'border-transparent bg-[var(--ash-surface-variant)]/40 text-[var(--ash-text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[var(--ash-text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            {tr('Succès', 'Success')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            {tr('Échecs', 'Failed')}
          </span>
          {onViewAllLogsClick && (
            <button
              type="button"
              onClick={onViewAllLogsClick}
              className="text-[var(--ash-primary)] font-semibold hover:underline"
            >
              {tr('Voir logs', 'View logs')}
            </button>
          )}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="w-full h-56 rounded-xl bg-[var(--ash-surface-variant)]/25 p-2">
        {viewType === 'BAR_CHART' && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
                width={26}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  borderColor: '#334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
                labelFormatter={(_, payload) =>
                  payload?.[0]?.payload?.dateFormatted || ''
                }
              />
              <Bar
                dataKey="successCount"
                name={tr('Succès', 'Success')}
                stackId="a"
                fill={SUCCESS_COLOR}
                radius={[3, 3, 0, 0]}
              />
              <Bar
                dataKey="failedCount"
                name={tr('Échecs', 'Failed')}
                stackId="a"
                fill={FAILED_COLOR}
                radius={[3, 3, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        )}

        {viewType === 'AREA_CHART' && (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats}>
              <defs>
                <linearGradient id="ashSuccessFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={SUCCESS_COLOR} stopOpacity={0.45} />
                  <stop offset="95%" stopColor={SUCCESS_COLOR} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
              <XAxis
                dataKey="dayLabel"
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: '#94A3B8' }}
                axisLine={false}
                tickLine={false}
                width={26}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0F172A',
                  borderColor: '#334155',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#F8FAFC',
                }}
              />
              <Area
                type="monotone"
                dataKey="successCount"
                name={tr('Succès', 'Success')}
                stroke={SUCCESS_COLOR}
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#ashSuccessFill)"
              />
              <Area
                type="monotone"
                dataKey="failedCount"
                name={tr('Échecs', 'Failed')}
                stroke={FAILED_COLOR}
                strokeWidth={2}
                fillOpacity={0.1}
                fill={FAILED_COLOR}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}

        {viewType === 'DONUT_RATIO' && (
          <div className="h-full flex items-center justify-around gap-4">
            <div className="w-40 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={42}
                    outerRadius={62}
                    paddingAngle={3}
                  >
                    {donutData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                <div className="font-bold text-emerald-400">
                  {totalSuccessful} {tr('Tentatives Réussies', 'Successful')}
                </div>
                <div className="text-[11px] text-[var(--ash-text-secondary)]">
                  {successRate.toFixed(1)}% {tr('de fiabilité', 'reliability')}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/30">
                <div className="font-bold text-red-400">
                  {totalFailed} {tr('Tentatives Échouées', 'Failed')}
                </div>
                <div className="text-[11px] text-[var(--ash-text-secondary)]">
                  {(100 - successRate).toFixed(1)}% {tr("d'erreurs réseau", 'network errors')}
                </div>
              </div>
              <div className="text-[11px] font-mono" style={{ color: ACCENT_BLUE }}>
                {tr('Volume total :', 'Total volume:')} {totalMb.toFixed(1)} MB
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
