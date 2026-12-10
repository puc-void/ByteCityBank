import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { AppShell } from '@/components/layout/AppShell';

const CommandCenter = lazy(() => import('@/pages/CommandCenter'));
const TransactionMonitor = lazy(() => import('@/pages/TransactionMonitor'));
const EventExplorer = lazy(() => import('@/pages/EventExplorer'));
const AccountInspector = lazy(() => import('@/pages/AccountInspector'));
const DecisionWorkbench = lazy(() => import('@/pages/DecisionWorkbench'));
const AnalystWorkbench = lazy(() => import('@/pages/AnalystWorkbench'));
const RulesetExplorer = lazy(() => import('@/pages/RulesetExplorer'));
const SystemHealth = lazy(() => import('@/pages/SystemHealth'));
const Settings = lazy(() => import('@/pages/Settings'));

function withBoundary(node: React.ReactNode) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingSkeleton />}>{node}</Suspense>
    </ErrorBoundary>
  );
}

export const AppRouter: React.FC = () => (
  <Routes>
    <Route element={<AppShell />}>
      <Route index element={withBoundary(<CommandCenter />)} />
      <Route path="transactions" element={withBoundary(<TransactionMonitor />)} />
      <Route path="events" element={withBoundary(<EventExplorer />)} />
      <Route path="accounts" element={withBoundary(<AccountInspector />)} />
      <Route path="workbench" element={withBoundary(<DecisionWorkbench />)} />
      <Route path="analyst" element={withBoundary(<AnalystWorkbench />)} />
      <Route path="rules" element={withBoundary(<RulesetExplorer />)} />
      <Route path="health" element={withBoundary(<SystemHealth />)} />
      <Route path="settings" element={withBoundary(<Settings />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Route>
  </Routes>
);
