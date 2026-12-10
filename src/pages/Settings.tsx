import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import type { z } from 'zod';
import { Button } from '@/components/common/Button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useBackendHealth } from '@/hooks/useBackendHealth';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionStore } from '@/store/sessionStore';
import { getAppEnvironment, getEnvApiBaseUrl } from '@/utils/config';
import { settingsFormSchema } from '@/utils/jsonValidation';

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

const Settings: React.FC = () => {
  const settings = useSessionStore((s) => s.settings);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const resetSettings = useSessionStore((s) => s.resetSettings);
  const showDemoData = useSessionStore((s) => s.showDemoData);
  const setShowDemoData = useSessionStore((s) => s.setShowDemoData);

  const { currentProbe, effectiveBaseUrl } = useBackendHealth();
  const pageRef = usePageEntryAnimation();
  const [savedNotice, setSavedNotice] = useState(false);

  const envBaseUrl = getEnvApiBaseUrl();
  const environmentLabel = getAppEnvironment();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: settings,
  });

  const onSubmit = (values: SettingsFormValues) => {
    updateSettings(values);
    setSavedNotice(true);
    globalThis.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReset = () => {
    resetSettings();
    reset();
    setSavedNotice(true);
    globalThis.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div ref={pageRef} className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8F2EE]">Settings</h1>
        <p className="mt-1 text-xs text-[#B9AAB5]">
          Configure API base URL, health polling cadence, GSAP animation preferences, and operator
          display settings.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="vc-card space-y-5 p-5 lg:col-span-8"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#F8F2EE]">Backend Connection</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#B9AAB5]">
                  API Base URL Override (optional)
                </label>
                <input
                  type="url"
                  placeholder={envBaseUrl || 'https://api.nightwatch.example.com'}
                  {...register('apiBaseUrlOverride')}
                  className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 font-mono text-xs text-[#F8F2EE] placeholder:text-[#887D8A] focus:border-[#FF6B9D] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#887D8A]">
                  Leave blank to use <code className="font-mono text-[#55DDE0]">VITE_API_BASE_URL</code>.
                </p>
                {errors.apiBaseUrlOverride && (
                  <p className="mt-1 text-xs text-[#EF6475]">
                    {errors.apiBaseUrlOverride.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#B9AAB5]">
                    Request Timeout (ms)
                  </label>
                  <input
                    type="number"
                    {...register('timeoutMs')}
                    className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 font-mono text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
                  />
                  {errors.timeoutMs && (
                    <p className="mt-1 text-xs text-[#EF6475]">{errors.timeoutMs.message}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#B9AAB5]">
                    Health Refresh Interval (ms)
                  </label>
                  <input
                    type="number"
                    {...register('healthPollIntervalMs')}
                    className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 font-mono text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
                  />
                  {errors.healthPollIntervalMs && (
                    <p className="mt-1 text-xs text-[#EF6475]">
                      {errors.healthPollIntervalMs.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-[#3D3446]/60 pt-4">
            <h2 className="text-sm font-semibold text-[#F8F2EE]">
              GSAP Motion & Accessibility
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3 text-xs text-[#B9AAB5]">
                <input
                  type="checkbox"
                  {...register('animationsEnabled')}
                  className="checkbox checkbox-xs checkbox-primary mt-0.5"
                />
                <div>
                  <span className="font-semibold text-[#F8F2EE]">Enable GSAP Animations</span>
                  <p className="mt-0.5 text-[11px] text-[#887D8A]">
                    Smooth entrance, drawer, timeline, and decision output motion.
                  </p>
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3 text-xs text-[#B9AAB5]">
                <input
                  type="checkbox"
                  {...register('reducedMotion')}
                  className="checkbox checkbox-xs checkbox-secondary mt-0.5"
                />
                <div>
                  <span className="font-semibold text-[#F8F2EE]">Force Reduced Motion</span>
                  <p className="mt-0.5 text-[11px] text-[#887D8A]">
                    Disables GSAP motion alongside OS prefers-reduced-motion.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="border-t border-[#3D3446]/60 pt-4">
            <h2 className="text-sm font-semibold text-[#F8F2EE]">Operator Preferences</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#B9AAB5]">
                  Operator Display Name
                </label>
                <input
                  type="text"
                  {...register('operatorName')}
                  className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
                />
                {errors.operatorName && (
                  <p className="mt-1 text-xs text-[#EF6475]">{errors.operatorName.message}</p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#B9AAB5]">
                  Operator Role Label
                </label>
                <input
                  type="text"
                  {...register('operatorRole')}
                  className="w-full rounded-lg border border-[#3D3446] bg-[#17151E] px-3 py-2 text-xs text-[#F8F2EE] focus:border-[#FF6B9D] focus:outline-none"
                />
                {errors.operatorRole && (
                  <p className="mt-1 text-xs text-[#EF6475]">{errors.operatorRole.message}</p>
                )}
              </div>
            </div>

            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3 text-xs text-[#B9AAB5]">
              <input
                type="checkbox"
                {...register('demoModeEnabled')}
                className="checkbox checkbox-xs checkbox-warning mt-0.5"
              />
              <div>
                <span className="font-semibold text-[#F8F2EE]">
                  Enable Synthetic Demo Simulation Fallback
                </span>
                <p className="mt-0.5 text-[11px] text-[#887D8A]">
                  Allows explicit Demo Mode simulation when the backend is unavailable. Simulated
                  responses are always labelled DEMO DATA.
                </p>
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <Button variant="pink" size="md" type="submit">
              <Save className="h-3.5 w-3.5" />
              Save Settings
            </Button>
            <Button variant="neutral" size="md" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </Button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#43C99A]">
                <CheckCircle2 className="h-4 w-4" />
                Saved
              </span>
            )}
          </div>
        </form>

        <aside className="vc-card space-y-4 p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F8F2EE]">Runtime Status</h2>
            <StatusBadge
              label={currentProbe?.available ? 'CONNECTED' : 'OFFLINE'}
              variant={currentProbe?.available ? 'LIVE' : 'DECLINE'}
            />
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#887D8A]">
                ENVIRONMENT (VITE_APP_ENV)
              </div>
              <div className="mt-1 font-mono text-[#F8F2EE]">{environmentLabel}</div>
            </div>

            <div className="rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#887D8A]">
                ENV VITE_API_BASE_URL
              </div>
              <div className="mt-1 break-all font-mono text-[#F8F2EE]">
                {envBaseUrl || 'Not configured'}
              </div>
            </div>

            <div className="rounded-lg border border-[#3D3446]/70 bg-[#17151E] p-3">
              <div className="text-[10px] uppercase tracking-wider text-[#887D8A]">
                EFFECTIVE API TARGET
              </div>
              <div className="mt-1 break-all font-mono text-[#55DDE0]">
                {effectiveBaseUrl || 'None (Demo only)'}
              </div>
            </div>
          </div>

          <Button
            variant="neutral"
            size="md"
            className="w-full"
            onClick={() => setShowDemoData(!showDemoData)}
          >
            {showDemoData ? 'Hide Synthetic Demo Data' : 'Show Synthetic Demo Data'}
          </Button>
        </aside>
      </div>
    </div>
  );
};

export default Settings;
