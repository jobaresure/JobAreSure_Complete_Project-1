import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Bot, RefreshCw, Activity, CheckCircle2, AlertTriangle, XCircle, Shield, Sparkles, Play, Info, Clock, Zap } from 'lucide-react';
import { adminJobAgentService, AgentHealthItem, AiHealthReport } from '../../services/adminJobAgentService';
import { getErrorMessage } from '../../utils';

const AGENT_LABELS: Record<string, { title: string; category: string; description: string }> = {
  resume_ai: { title: 'Resume AI Generator', category: 'Seeker', description: 'Structured multi-section AI resume generation' },
  ai_polish: { title: 'AI Resume Polish', category: 'Seeker', description: 'Professional action verb & bullet polisher' },
  ats: { title: 'ATS Scoring Engine', category: 'Seeker', description: 'ATS compatibility, keyword gap & format auditor' },
  resume_tailoring: { title: 'Resume Job Tailoring', category: 'Seeker', description: 'Resume to job description targeted matching' },
  recruiter_job_ai: { title: 'Recruiter AI Job Generator', category: 'Recruiter', description: 'Natural language prompt to job posting builder' },
  job_quality_audit: { title: 'Job Quality Audit', category: 'Recruiter', description: 'Pre-publish completeness & bias quality auditor' },
  candidate_matching: { title: 'AI Candidate Matching', category: 'Recruiter', description: 'Applicant profile & resume fit scoring engine' },
  job_discovery: { title: 'External Job Discovery Agent', category: 'Ecosystem', description: 'External feed scanner & deduplication pipeline' },
  company_verification: { title: 'Company Verification', category: 'Trust Layer', description: 'Corporate master data & GST verification' },
  job_verification: { title: 'Job Verification Engine', category: 'Trust Layer', description: 'Cross-verification against official career portals' },
  risk_engine: { title: 'Website & Scam Risk Engine', category: 'Trust Layer', description: 'Scam fee detection, domain check & risk signal analyzer' },
};

export function AdminAiHealth() {
  const qc = useQueryClient();
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ agentId: string; result: AgentHealthItem } | null>(null);

  const { data: health, isLoading, isRefetching, refetch } = useQuery({
    queryKey: ['admin-ai-health'],
    queryFn: adminJobAgentService.getAiHealth,
    refetchInterval: 60000,
  });

  const testMutation = useMutation({
    mutationFn: (agentId: string) => adminJobAgentService.testAgent(agentId),
    onSuccess: (data, agentId) => {
      setTestResult({ agentId, result: data });
      toast.success(`Diagnostic test complete for ${AGENT_LABELS[agentId]?.title || agentId}`);
      qc.invalidateQueries({ queryKey: ['admin-ai-health'] });
    },
    onError: (err) => toast.error('Diagnostic test failed: ' + getErrorMessage(err)),
  });

  const getStatusBadge = (status: AgentHealthItem['status']) => {
    switch (status) {
      case 'ONLINE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> ONLINE</span>;
      case 'DEGRADED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5 text-amber-400" /> DEGRADED</span>;
      case 'OFFLINE':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1"><XCircle className="w-3.5 h-3.5 text-rose-400" /> OFFLINE</span>;
      case 'NOT_CONFIGURED':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-500/20 text-gray-400 border border-gray-500/30 flex items-center gap-1"><Info className="w-3.5 h-3.5 text-gray-400" /> NOT CONFIGURED</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1"><XCircle className="w-3.5 h-3.5 text-red-400" /> ERROR</span>;
    }
  };

  const agentsList = Object.keys(AGENT_LABELS);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--color-foreground)' }}>
            <Activity className="w-6 h-6 text-blue-400" />
            🤖 JOBARESURE AI & AGENT HEALTH
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            Real-time diagnostic health system verifying all 11 AI engines, verification tools, and background agents end-to-end.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isLoading || isRefetching}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white gradient-primary hover:opacity-90 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
          {isRefetching ? 'Testing...' : 'Run Full Diagnostic Scan'}
        </button>
      </div>

      {health && (
        <div className="card p-4 flex items-center justify-between text-xs border border-gray-800 bg-gray-900/60">
          <div className="flex items-center gap-4">
            <span className="text-gray-400"><strong>Last Diagnostic Run:</strong> {health.timestamp}</span>
            <span className="text-gray-400"><strong>Total Ecosystem Latency:</strong> {health.total_latency_ms} ms</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-emerald-400 font-semibold uppercase tracking-wide">Diagnostic Monitor Active</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Running real diagnostic tests across AI ecosystem...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {agentsList.map((id) => {
            const info = AGENT_LABELS[id];
            const agentHealth = health?.agents?.[id] || { status: 'OFFLINE', latency_ms: 0 };
            const isTesting = testMutation.isPending && testMutation.variables === id;

            return (
              <div key={id} className="card p-5 space-y-4 border transition-all hover:border-blue-500/40" style={{ borderColor: 'var(--color-border)' }}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide bg-blue-950 text-blue-300 border border-blue-800/40">
                      {info.category}
                    </span>
                    <h3 className="font-bold text-sm text-white mt-1.5">{info.title}</h3>
                  </div>
                  {getStatusBadge(agentHealth.status)}
                </div>

                <p className="text-xs text-gray-400 min-h-[32px]">{info.description}</p>

                <div className="flex items-center justify-between pt-2 border-t border-gray-800 text-xs">
                  <div className="flex items-center gap-1 text-gray-400 font-mono">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>{agentHealth.latency_ms} ms</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => testMutation.mutate(id)}
                    disabled={isTesting}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-800 text-gray-200 hover:bg-blue-600 hover:text-white transition-colors border border-gray-700 disabled:opacity-50"
                  >
                    {isTesting ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Play className="w-3 h-3" />}
                    {isTesting ? 'Testing...' : 'Test Agent'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Diagnostic Result Modal */}
      {testResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="card p-6 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between border-b pb-3 border-gray-800">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-base text-white">Diagnostic Result: {AGENT_LABELS[testResult.agentId]?.title}</h3>
              </div>
              <button onClick={() => setTestResult(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between bg-gray-900 p-3 rounded-xl border border-gray-800">
                <span>Execution Status:</span>
                {getStatusBadge(testResult.result.status)}
              </div>

              <div className="flex items-center justify-between bg-gray-900 p-3 rounded-xl border border-gray-800">
                <span>Execution Latency:</span>
                <span className="font-mono text-amber-400 font-semibold">{testResult.result.latency_ms} ms</span>
              </div>

              <div className="bg-gray-900 p-3 rounded-xl border border-gray-800 space-y-1">
                <p className="text-gray-400 font-semibold uppercase">Diagnostic Output / Evidence:</p>
                <pre className="p-2 bg-black/60 rounded text-[11px] text-gray-300 overflow-x-auto font-mono max-h-40 whitespace-pre-wrap">
                  {JSON.stringify(testResult.result, null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setTestResult(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                Close Diagnostic
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
