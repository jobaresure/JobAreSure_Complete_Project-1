import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Bot, RefreshCw, CheckCircle2, XCircle, ShieldAlert, ExternalLink, Sparkles, Building2, MapPin } from 'lucide-react';
import { adminJobAgentService, DiscoveredJob } from '../../services/adminJobAgentService';
import { getErrorMessage } from '../../utils';

export function AdminJobAgent() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<DiscoveredJob | null>(null);

  const { data: statusData } = useQuery({
    queryKey: ['admin-job-agent-status'],
    queryFn: () => adminJobAgentService.getStatus(),
    refetchInterval: 15000,
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-pending-jobs', page],
    queryFn: () => adminJobAgentService.getPendingJobs(page, 20),
  });

  const scanMutation = useMutation({
    mutationFn: adminJobAgentService.triggerScan,
    onSuccess: (res) => {
      if (res.status === 'UNAVAILABLE') {
        toast.error(res.message || 'Job discovery service is currently unavailable.');
      } else {
        toast.success(res.message || 'Job discovery scan completed!');
      }
      qc.invalidateQueries({ queryKey: ['admin-pending-jobs'] });
      qc.invalidateQueries({ queryKey: ['admin-job-agent-status'] });
    },
    onError: (err) => toast.error('Scan failed: ' + getErrorMessage(err)),
  });

  const approveMutation = useMutation({
    mutationFn: adminJobAgentService.approveJob,
    onSuccess: () => {
      toast.success('Job approved and published!');
      setSelectedJob(null);
      qc.invalidateQueries({ queryKey: ['admin-pending-jobs'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const rejectMutation = useMutation({
    mutationFn: adminJobAgentService.rejectJob,
    onSuccess: () => {
      toast.success('Job rejected!');
      setSelectedJob(null);
      qc.invalidateQueries({ queryKey: ['admin-pending-jobs'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const isServiceOnline = statusData?.service_status === 'ONLINE';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--color-foreground)' }}>
            <Bot className="w-6 h-6 text-blue-400" />
            External AI Job Discovery Agent — Moderation Center
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            Review external job postings discovered across permitted official feeds & employer career portals.
          </p>
        </div>
        <button
          onClick={() => scanMutation.mutate()}
          disabled={scanMutation.isPending || !isServiceOnline}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white gradient-primary hover:opacity-90 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${scanMutation.isPending ? 'animate-spin' : ''}`} />
          {scanMutation.isPending ? 'Scanning...' : 'Trigger AI Job Scan'}
        </button>
      </div>

      {/* Service & Scheduler Observability Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-4 space-y-1">
          <p className="text-xs text-gray-400 font-medium uppercase">Discovery Service</p>
          <div className="flex items-center gap-2 font-bold text-sm">
            <span className={`w-2.5 h-2.5 rounded-full ${isServiceOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
            <span className={isServiceOnline ? 'text-emerald-400' : 'text-rose-400'}>
              {isServiceOnline ? '🟢 ONLINE / RUNNING' : '🔴 UNAVAILABLE'}
            </span>
          </div>
        </div>

        <div className="card p-4 space-y-1">
          <p className="text-xs text-gray-400 font-medium uppercase">APScheduler Daemon</p>
          <p className="font-bold text-sm text-blue-400">
            {statusData?.scheduler_status === 'ENABLED' ? `🟢 ENABLED (${statusData?.scan_interval_minutes || 60}m)` : '🔴 DISABLED'}
          </p>
          {statusData?.next_scan_time && (
            <p className="text-[10px] text-gray-400 truncate">Next: {new Date(statusData.next_scan_time).toLocaleTimeString()}</p>
          )}
        </div>

        <div className="card p-4 space-y-1">
          <p className="text-xs text-gray-400 font-medium uppercase">Last Discovered Run</p>
          <p className="font-bold text-sm text-white">
            {statusData?.latest_run ? `${statusData.latest_run.total_discovered} Jobs Discovered` : 'No runs yet'}
          </p>
          <p className="text-[10px] text-emerald-400">
            {statusData?.latest_run ? `${statusData.latest_run.auto_published} Auto-Published` : '—'}
          </p>
        </div>

        <div className="card p-4 space-y-1">
          <p className="text-xs text-gray-400 font-medium uppercase">Deduplication Precision</p>
          <p className="font-bold text-sm text-amber-400">
            {statusData?.latest_run ? `${statusData.latest_run.duplicates_skipped} Duplicates Skipped` : '0'}
          </p>
          <p className="text-[10px] text-gray-400">
            {statusData?.latest_run ? `Trigger: ${statusData.latest_run.trigger_type}` : '—'}
          </p>
        </div>
      </div>

      {/* Job Source Registry & Trust Health Section */}
      <div className="card p-5 space-y-3">

        <h3 className="font-bold text-sm text-white flex items-center gap-2">
          <Building2 className="w-4 h-4 text-blue-400" />
          Job Source Registry & Trust Policies ({statusData?.sources?.length || 0} Configured Feeds)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 uppercase font-semibold">
                <th className="pb-2">Source Name & Type</th>
                <th className="pb-2">API Feed Base URL</th>
                <th className="pb-2">Trust Policy</th>
                <th className="pb-2">Health Status</th>
                <th className="pb-2">Scan Interval</th>
                <th className="pb-2">Total Published</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {statusData?.sources?.map((src: any) => (
                <tr key={src.id} className="hover:bg-blue-900/10">
                  <td className="py-2.5 font-medium text-white">
                    {src.name}
                    <span className="block text-[10px] text-gray-400">{src.source_type} Feed • Attribution: {src.attribution_name}</span>
                  </td>
                  <td className="py-2.5 text-gray-400 truncate max-w-[200px]">
                    <a href={src.base_url} target="_blank" rel="noreferrer" className="text-blue-400 hover:underline">{src.base_url}</a>
                  </td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      src.policy === 'AUTO_PUBLISH_ALLOWED' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/40' :
                      src.policy === 'REVIEW_REQUIRED' ? 'bg-amber-950 text-amber-400 border border-amber-800/40' :
                      'bg-rose-950 text-rose-400 border border-rose-800/40'
                    }`}>
                      {src.policy}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${src.status === 'HEALTHY' ? 'text-emerald-400 bg-emerald-950/60' : 'text-rose-400 bg-rose-950/60'}`}>
                      {src.status === 'HEALTHY' ? '🟢 HEALTHY' : '🔴 ERROR'}
                    </span>
                  </td>
                  <td className="py-2.5 text-gray-300 font-medium">Every {src.scan_interval_minutes}m</td>
                  <td className="py-2.5 text-emerald-400 font-bold">{src.total_jobs_published} Jobs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>



      {isLoading ? (
        <div className="p-8 text-center text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Loading pending discovered jobs...</div>
      ) : !data?.jobs?.length ? (
        <div className="card p-8 text-center space-y-3">
          <Bot className="w-12 h-12 text-blue-400 mx-auto" />
          <h3 className="font-semibold text-lg" style={{ color: 'var(--color-foreground)' }}>No Pending Jobs</h3>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--color-muted-foreground)' }}>
            All discovered jobs have been reviewed or no new external job postings were discovered. Trigger a scan to discover jobs.
          </p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Job Title & Company</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Source & URL</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Risk Check</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Verification</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Quality</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {data.jobs.map((j) => (
                  <tr key={j.id} className="hover:bg-blue-900/10 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{j.title}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-0.5">
                        <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{j.company_name}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{j.location}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="text-blue-400 font-medium">{j.source_name}</p>
                      {j.source_url && (
                        <a href={j.source_url} target="_blank" rel="noreferrer" className="text-gray-400 hover:underline flex items-center gap-1 truncate max-w-[150px]">
                          <ExternalLink className="w-3 h-3" /> {j.source_url}
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        j.risk_status === 'SAFE' ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800/40' :
                        j.risk_status === 'LOW_RISK' ? 'bg-blue-950/60 text-blue-400 border border-blue-800/40' :
                        'bg-rose-950/60 text-rose-400 border border-rose-800/40'
                      }`}>
                        {j.risk_status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        j.verification_status === 'APPROVED' ? 'bg-emerald-950/60 text-emerald-400' :
                        j.verification_status === 'PENDING' ? 'bg-amber-950/60 text-amber-400' :
                        'bg-gray-800 text-gray-400'
                      }`}>
                        {j.verification_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-blue-400">
                      {j.quality_score}/100
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedJob(j)}
                          className="px-2.5 py-1 text-xs rounded border border-gray-700 text-gray-300 hover:bg-gray-800"
                        >
                          Inspect
                        </button>
                        <button
                          onClick={() => approveMutation.mutate(j.id)}
                          className="p-1 rounded bg-emerald-950 text-emerald-400 hover:bg-emerald-900 border border-emerald-800/40"
                          title="Approve & Publish"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => rejectMutation.mutate(j.id)}
                          className="p-1 rounded bg-rose-950 text-rose-400 hover:bg-rose-900 border border-rose-800/40"
                          title="Reject"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inspect Job Details Modal */}
      {selectedJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="card p-6 max-w-2xl w-full space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 border-gray-800">
              <h3 className="font-bold text-lg text-white">{selectedJob.title}</h3>
              <button onClick={() => setSelectedJob(null)} className="text-gray-400 hover:text-white">✕</button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-gray-900 p-3 rounded-xl border border-gray-800 space-y-1">
                <p className="text-gray-400 font-semibold uppercase">Source & Verification Evidence</p>
                <p><strong>Source:</strong> {selectedJob.source_name}</p>
                {selectedJob.source_url && (
                  <p className="truncate"><strong>URL:</strong> <a href={selectedJob.source_url} target="_blank" rel="noreferrer" className="text-blue-400 underline">{selectedJob.source_url}</a></p>
                )}
                <p><strong>External ID:</strong> {selectedJob.external_job_id || 'N/A'}</p>
              </div>

              <div className="bg-gray-900 p-3 rounded-xl border border-gray-800 space-y-1">
                <p className="text-gray-400 font-semibold uppercase">Risk Analysis Signals</p>
                <p><strong>Risk Status:</strong> {selectedJob.risk_status}</p>
                <p><strong>Quality Score:</strong> {selectedJob.quality_score}/100</p>
                {selectedJob.risk_signals.length > 0 && (
                  <div className="text-rose-400 font-medium pt-1">
                    ⚠️ {selectedJob.risk_signals.join(' | ')}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-bold text-gray-300">Job Description:</p>
              <div className="p-3 bg-gray-900 rounded-xl border border-gray-800 text-gray-300 max-h-48 overflow-y-auto whitespace-pre-wrap">
                {selectedJob.description}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => rejectMutation.mutate(selectedJob.id)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-rose-950 text-rose-300 border border-rose-800/50 hover:bg-rose-900"
              >
                Reject Job
              </button>
              <button
                onClick={() => approveMutation.mutate(selectedJob.id)}
                className="px-5 py-2 rounded-xl text-xs font-semibold text-white gradient-primary"
              >
                Approve & Publish to JobAreSure
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
