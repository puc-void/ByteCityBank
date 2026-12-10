import React, { useMemo } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { LatencyProbeChart } from '@/components/charts/LatencyProbeChart';
import { Button } from '@/components/common/Button';
import { DataTable, type DataTableColumn } from '@/components/common/DataTable';
import { JsonViewer } from '@/components/common/JsonViewer';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import type { ClientRequestErrorRecord } from '@/types/api';
import { formatDateTimeUtc, formatRelativeSeconds } from '@/utils/formatDate';

const SystemHealth: React.FC = () => {
  const {
    healthQuery,
    currentProbe,
    healthHistory,
    lastSuccessfulHealthAt,
    clientErrors,
    clearClientErrors,
    effectiveBaseUrl,
  } = useBackendHealth();

  const pageRef = usePageEntryAnimation();

  const availabilityPct = useMemo(() => {
    if (healthHistory.length < 3) return null;
    const okCount = healthHistory.filter((p) => p.available).length;
    return `${((okCount / healthHistory.length) * 100).toFixed(2)}%`;
  }, [healthHistory]);

  const isOperational = Boolean(currentProbe?.available);

  const errorColumns: DataTableColumn<ClientRequestErrorRecord>[] = [
    {
      key: 'ts',
      header: 'TIMESTAMP',
      render: (r) => (
        <span className="font-mono text-[11px] text-[#B9AAB5]">
          {formatDateTimeUtc(r.timestamp)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      render: (r) => <StatusBadge label={r.statusCode} variant="DECLINE" />,
    },
    {
      key: 'endpoint',
      header: 'ENDPOINT',
      render: (r) => <span className="font-mono text-xs text-[#55DDE0]">{r.endpoint}</span>,
    },
    {
      key: 'msg',
      header: 'MESSAGE',
      render: (r) => <span className="text-xs text-[#B9AAB5]">{r.detail}</span>,
    },
  ];

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8F2EE]">
            System Health & Telemetry
          </h1>
          <p className="mt-1 text-xs text-[#B9AAB5]">
            Real-time API availability and latency diagnostics from GET /health.
          </p>
        </div>

        <Button
          variant="neutral"
          size="md"
          disabled={healthQuery.isFetching}
          onClick={() => void healthQuery.refetch()}
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#55DDE0] ${healthQuery.isFetching ? 'animate-spin' : ''}`} />
          Run Health Probe
        </Button>
      </div>

      {/* Top Status Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div data-gsap="kpi-card" className="vc-card p-4">
          <div className="flex items-center justify-between text-xs text-[#B9AAB5]">
            <span>Backend Status</span>
            <CheckCircle2
              className={`h-4 w-4 ${isOperational ? 'text-[#43C99A]' : 'text-[#EF6475]'}`}
            />
          </div>
          <div className="mt-2.5">
            <StatusBadge
              label={currentProbe?.statusText ?? 'CHECKING'}
              variant={isOperational ? 'APPROVE' : 'DECLINE'}
              dot
              size="sm"
            />
          </div>
          <div className="mt-2 truncate font-mono text-[11px] text-[#887D8A]">
            {effectiveBaseUrl || 'VITE_API_BASE_URL not configured'}
          </div>
        </div>

        <div data-gsap="kpi-card" className="vc-card p-4">
          <div className="flex items-center justify-between text-xs text-[#B9AAB5]">
            <span>Observed Availability</span>
            <ShieldCheck className="h-4 w-4 text-[#55DDE0]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#F8F2EE]">
            {availabilityPct ?? 'Measuring'}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#887D8A]">
            {healthHistory.length < 3
              ? `Need ≥3 probes (${healthHistory.length} recorded)`
              : `From ${healthHistory.length} observed checks`}
          </div>
        </div>

        <div data-gsap="kpi-card" className="vc-card p-4">
          <div className="flex items-center justify-between text-xs text-[#B9AAB5]">
            <span>Last Successful Health Check</span>
            <Clock className="h-4 w-4 text-[#FF6B9D]" />
          </div>
          <div className="mt-2 font-mono text-base font-semibold text-[#F8F2EE]">
            {lastSuccessfulHealthAt ? formatRelativeSeconds(lastSuccessfulHealthAt) : 'None'}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#887D8A]">
            {lastSuccessfulHealthAt
              ? formatDateTimeUtc(lastSuccessfulHealthAt)
              : 'No successful check yet'}
          </div>
        </div>

        <div data-gsap="kpi-card" className="vc-card p-4">
          <div className="flex items-center justify-between text-xs text-[#B9AAB5]">
            <span>Response Latency</span>
            <Activity className="h-4 w-4 text-[#55DDE0]" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-[#F8F2EE]">
            {typeof currentProbe?.latencyMs === 'number' ? `${currentProbe.latencyMs}ms` : '—'}
          </div>
          <div className="mt-1 font-mono text-[11px] text-[#887D8A]">
            GET /health round-trip
          </div>
        </div>
      </div>

      {/* Observed Latency Chart */}
      <LatencyProbeChart probes={healthHistory} />

      {/* Bottom Split: Raw Health Response + Recent Connection Errors */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="vc-card space-y-3 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F8F2EE]">{'<>'} Raw Health Response</h2>
            <StatusBadge
              label={
                currentProbe?.httpStatus
                  ? `HTTP ${currentProbe.httpStatus}`
                  : currentProbe?.statusText ?? 'OFFLINE'
              }
              variant={isOperational ? 'APPROVE' : 'DECLINE'}
            />
          </div>

          <JsonViewer
            data={
              currentProbe?.payload ?? {
                available: false,
                status: currentProbe?.statusText ?? 'UNAVAILABLE',
                error: currentProbe?.errorMessage ?? 'Backend endpoint unreachable.',
                checked_at: currentProbe?.checkedAt ?? null,
              }
            }
            title="GET /health"
            maxHeightClass="max-h-64"
          />
        </div>

        <div className="vc-card overflow-hidden lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3D3446]/70 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#FF6B9D]" />
              <h2 className="text-sm font-semibold text-[#F8F2EE]">Recent Connection Errors</h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] text-[#887D8A]">
                {clientErrors.length} recorded
              </span>
              {clientErrors.length > 0 && (
                <Button variant="neutral" size="xs" onClick={clearClientErrors}>
                  <Trash2 className="h-3 w-3" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          <DataTable
            columns={errorColumns}
            rows={clientErrors}
            rowKey={(r) => r.id}
            minWidthClass="min-w-[540px]"
            emptyMessage="No frontend connection or HTTP errors recorded."
          />
        </div>
      </div>
    </div>
  );
};

export default SystemHealth;
