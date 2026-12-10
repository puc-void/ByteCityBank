import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Code2,
  GitBranch,
  LayoutList,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { JsonViewer } from '@/components/common/JsonViewer';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { usePageEntryAnimation } from '@/hooks/useGSAPAnimations';
import { useSessionEvents } from '@/hooks/useSessionEvents';
import type { ConditionTreeNode, RulesetDocument, RulesetRule } from '@/types/rules';
import { sanitizeText } from '@/utils/formatCurrency';

const ConditionTreeView: React.FC<{ node: ConditionTreeNode; depth?: number }> = ({
  node,
  depth = 0,
}) => {
  if (node.kind === 'leaf') {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#3D3446]/60 bg-[#211B28]/70 px-3 py-2 font-mono text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#F8F2EE]">{sanitizeText(node.fact, node.description)}</span>
          {node.operator && <span className="text-[#887D8A]">{node.operator}</span>}
          {node.value !== undefined && (
            <span className="rounded bg-[#302A36] px-2 py-0.5 text-[#FF9B71]">
              {typeof node.value === 'string' ? `"${node.value}"` : String(node.value)}
            </span>
          )}
        </div>
        <span className="font-sans text-[11px] text-[#887D8A]">{node.description}</span>
      </div>
    );
  }

  const badgeCls =
    node.logical === 'AND'
      ? 'border-[#55DDE0]/40 bg-[#55DDE0]/15 text-[#55DDE0]'
      : node.logical === 'OR'
        ? 'border-[#9B83CF]/40 bg-[#9B83CF]/15 text-[#9B83CF]'
        : 'border-[#EF6475]/40 bg-[#EF6475]/15 text-[#EF6475]';

  return (
    <div
      className={`space-y-2 rounded-lg border border-[#3D3446]/60 bg-[#17151E] p-3 ${
        depth > 0 ? 'ml-3' : ''
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold ${badgeCls}`}>
          {node.logical}
        </span>
        <span className="text-xs text-[#B9AAB5]">
          {node.label ??
            (node.logical === 'AND'
              ? 'All of the following must be true:'
              : node.logical === 'OR'
                ? 'At least one of:'
                : 'Negated condition:')}
        </span>
      </div>
      <div className="space-y-1.5 pl-2">
        {node.children.map((child, idx) => (
          <ConditionTreeView key={idx} node={child} depth={depth + 1} />
        ))}
      </div>
    </div>
  );
};

function parseUploadedRuleset(raw: string): { ok: true; doc: RulesetDocument } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Ruleset JSON must be an object.' };
    }
    if (!Array.isArray(parsed.rules)) {
      return { ok: false, error: 'Ruleset JSON must contain a "rules" array.' };
    }
    return {
      ok: true,
      doc: {
        ...parsed,
        version:
          typeof parsed.version === 'string' && parsed.version.trim()
            ? parsed.version
            : 'local-ruleset',
        default_decision:
          parsed.default_decision === 'APPROVE' ||
          parsed.default_decision === 'HOLD' ||
          parsed.default_decision === 'DECLINE' ||
          parsed.default_decision === 'ACK'
            ? parsed.default_decision
            : 'APPROVE',
        rules: parsed.rules as RulesetRule[],
      },
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON file' };
  }
}

const RulesetExplorer: React.FC = () => {
  const { activeRuleset, rulesetSource, setRuleset, showDemoData } = useSessionEvents();
  const pageRef = usePageEntryAnimation();
  const fileRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'cards' | 'json'>('cards');
  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('ALL');
  const [expandedRuleIds, setExpandedRuleIds] = useState<Record<string, boolean>>({
    'RULE-WIRE-004': true,
    'RULE-CARD-019': true,
  });
  const [uploadError, setUploadError] = useState<string | null>(null);

  const rules = useMemo(() => {
    if (!activeRuleset?.rules) return [];
    const q = search.trim().toLowerCase();
    return [...activeRuleset.rules]
      .filter((r) => {
        const dec = r.decision ?? r.outcome ?? activeRuleset.default_decision;
        if (decisionFilter !== 'ALL' && dec !== decisionFilter) return false;
        if (!q) return true;
        const hay = `${r.id} ${r.text ?? ''} ${r.rule_text ?? ''} ${r.reason_code ?? ''}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  }, [activeRuleset, search, decisionFilter]);

  const enabledCount = useMemo(
    () => (activeRuleset?.rules ?? []).filter((r) => r.enabled !== false).length,
    [activeRuleset],
  );

  const toggleRule = (id: string) => {
    setExpandedRuleIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const r of rules) next[r.id] = true;
    setExpandedRuleIds(next);
  };

  const collapseAll = () => setExpandedRuleIds({});

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    const text = await file.text();
    const res = parseUploadedRuleset(text);
    if (!res.ok) {
      setUploadError(res.error);
    } else {
      setRuleset(res.doc, 'LOCAL_UPLOAD');
    }
    e.target.value = '';
  };

  return (
    <div ref={pageRef} className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F8F2EE]">
              Ruleset Explorer
            </h1>
            {rulesetSource === 'DEMO_SAMPLE' && showDemoData && (
              <StatusBadge label="DEMO DATA" variant="DEMO" />
            )}
            {rulesetSource === 'OBSERVED_EVENT' && (
              <StatusBadge label="OBSERVED IN SESSION" variant="LIVE" />
            )}
          </div>
          <p className="mt-1 text-xs text-[#B9AAB5]">
            Inspect fraud detection rules, evaluation priorities, and logical condition trees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="neutral" size="sm" onClick={expandAll}>
            Expand All
          </Button>
          <Button variant="neutral" size="sm" onClick={collapseAll}>
            Collapse All
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Button variant="neutral" size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-3.5 w-3.5 text-[#55DDE0]" />
            Load JSON
          </Button>
        </div>
      </div>

      {uploadError && (
        <div className="rounded-lg border border-[#EF6475]/45 bg-[#EF6475]/10 p-3 text-xs text-[#EF6475]">
          {uploadError}
        </div>
      )}

      {!activeRuleset ? (
        <EmptyState
          icon={GitBranch}
          title="No ruleset observed yet"
          description="No SESSION_START or RULES_UPDATE event containing a ruleset has been observed, and Demo Data is hidden. Submit a RULES_UPDATE event, upload a local JSON ruleset, or enable Demo Data."
        />
      ) : (
        <>
          {/* Top 4 Summary Cards */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="vc-card p-4">
              <div className="text-[11px] text-[#887D8A]">Ruleset Version</div>
              <div className="mt-1.5 font-mono text-base font-bold text-[#F8F2EE]">
                {sanitizeText(activeRuleset.version)}
              </div>
              <div className="mt-1 text-[11px] text-[#887D8A]">Source: {rulesetSource}</div>
            </div>

            <div className="vc-card p-4">
              <div className="text-[11px] text-[#887D8A]">Default Decision</div>
              <div className="mt-2">
                <StatusBadge label={activeRuleset.default_decision} size="sm" />
              </div>
              <div className="mt-1 text-[11px] text-[#887D8A]">Fallback when no rules match</div>
            </div>

            <div className="vc-card p-4">
              <div className="text-[11px] text-[#887D8A]">Total Rules</div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#F8F2EE]">
                {activeRuleset.rules.length}
              </div>
              <div className="mt-1 text-[11px] text-[#887D8A]">Loaded in active tree</div>
            </div>

            <div className="vc-card p-4">
              <div className="text-[11px] text-[#887D8A]">Enabled Rules</div>
              <div className="mt-1.5 font-display text-2xl font-bold text-[#F8F2EE]">
                {enabledCount}{' '}
                <span className="font-mono text-xs font-normal text-[#887D8A]">
                  / {activeRuleset.rules.length} active
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#887D8A]">
                {activeRuleset.rules.length - enabledCount} disabled
              </div>
            </div>
          </div>

          {/* Search, Decision Filter & View Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Filter by Rule ID or description..."
              className="w-full sm:w-80"
            />

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                {(['ALL', 'DECLINE', 'HOLD', 'APPROVE'] as const).map((dec) => (
                  <button
                    key={dec}
                    type="button"
                    onClick={() => setDecisionFilter(dec)}
                    className={`rounded border px-2.5 py-1 font-mono text-[10px] font-semibold transition ${
                      decisionFilter === dec
                        ? 'border-[#FF6B9D] bg-[#FF6B9D]/15 text-[#FF6B9D]'
                        : 'border-[#3D3446] bg-[#292330] text-[#B9AAB5] hover:text-[#F8F2EE]'
                    }`}
                  >
                    {dec}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-lg border border-[#3D3446] bg-[#211B28] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                    viewMode === 'cards' ? 'bg-[#302A36] text-[#F8F2EE]' : 'text-[#887D8A]'
                  }`}
                >
                  <LayoutList className="h-3.5 w-3.5 text-[#FF6B9D]" />
                  Rule Cards
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('json')}
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium ${
                    viewMode === 'json' ? 'bg-[#302A36] text-[#F8F2EE]' : 'text-[#887D8A]'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5 text-[#55DDE0]" />
                  Formatted JSON
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'json' ? (
            <JsonViewer
              data={activeRuleset}
              title={`Formatted JSON Ruleset · ${sanitizeText(activeRuleset.version)}`}
              maxHeightClass="max-h-[560px]"
            />
          ) : (
            <div className="space-y-3">
              {rules.map((rule) => {
                const isExpanded = Boolean(expandedRuleIds[rule.id]);
                const decision = rule.decision ?? rule.outcome ?? activeRuleset.default_decision;
                const enabled = rule.enabled !== false;
                const englishText =
                  rule.text ?? rule.rule_text ?? rule.description ?? 'No rule text provided.';

                return (
                  <article key={rule.id} className="vc-card overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleRule(rule.id)}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-[#302A36]/50"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-[#B9AAB5]" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-[#B9AAB5]" />
                        )}
                        <span className="rounded border border-[#3D3446] bg-[#17151E] px-2 py-0.5 font-mono text-xs font-semibold text-[#F8F2EE]">
                          {sanitizeText(rule.id)}
                        </span>
                        <span className="rounded border border-[#3D3446] bg-[#302A36] px-2 py-0.5 font-mono text-[10px] text-[#B9AAB5]">
                          P{rule.priority ?? '—'}
                        </span>
                        <StatusBadge label={decision} />
                      </div>

                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className={enabled ? 'text-[#FF6B9D]' : 'text-[#887D8A]'}>
                          {enabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <span
                          className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 ${
                            enabled ? 'bg-[#FF6B9D]' : 'bg-[#3D3446]'
                          }`}
                        >
                          <span
                            className={`h-3 w-3 rounded-full bg-[#17151E] transition-transform ${
                              enabled ? 'translate-x-3' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="space-y-4 border-t border-[#3D3446]/60 px-5 py-4">
                        <div>
                          <div className="text-[11px] font-medium text-[#887D8A]">Description</div>
                          <p className="mt-1 text-xs leading-relaxed text-[#F8F2EE]">
                            {sanitizeText(englishText)}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
                          <span className="text-[#887D8A]">
                            Fraud Reason:{' '}
                            <span className="text-[#F3B85D]">
                              {sanitizeText(rule.reason_code, '—')}
                            </span>
                          </span>
                          <span className="text-[#887D8A]">
                            Freeze Action:{' '}
                            <span className="text-[#EF6475]">
                              {sanitizeText(rule.freeze_action, 'NONE')}
                            </span>
                          </span>
                          <span className="text-[#887D8A]">
                            Stop Behavior:{' '}
                            <span className="text-[#55DDE0]">
                              {sanitizeText(rule.stop_behavior, 'STOP_ON_MATCH')}
                            </span>
                          </span>
                        </div>

                        <div>
                          <div className="mb-2 text-[11px] font-medium text-[#887D8A]">
                            Logical Condition Tree
                          </div>
                          {rule.condition_tree ? (
                            <ConditionTreeView node={rule.condition_tree} />
                          ) : (
                            <div className="rounded border border-[#3D3446]/60 bg-[#17151E] p-3 text-xs text-[#887D8A]">
                              No structured condition tree attached. View Formatted JSON for full
                              rule fields.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default RulesetExplorer;
