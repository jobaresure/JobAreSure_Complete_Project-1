import axiosInstance, { extractData } from '../api/axiosInstance';

export interface DiscoveredJob {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  skills: string[];
  salary_min: number;
  salary_max: number;
  experience_min: number;
  experience_max: number;
  status: string;
  company_name: string;
  posted_at?: string;
  source_type: 'RECRUITER' | 'EXTERNAL';
  source_name: string;
  source_url?: string;
  external_job_id?: string;
  verification_status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVIEW_NEEDED';
  risk_status: 'SAFE' | 'LOW_RISK' | 'MEDIUM_RISK' | 'HIGH_RISK';
  risk_signals: string[];
  quality_score: number;
}

export interface AuditLogItem {
  id: number;
  user_id?: number;
  user_email?: string;
  role?: string;
  action: string;
  resource?: string;
  ip_address?: string;
  details?: string;
  created_at?: string;
}

export interface AgentHealthItem {
  status: 'ONLINE' | 'DEGRADED' | 'OFFLINE' | 'NOT_CONFIGURED' | 'ERROR';
  latency_ms: number;
  validation_passed?: boolean;
  details?: string;
  error?: string;
  score?: number;
  grade?: string;
  sample_output?: string;
  jobs_discovered?: number;
  duplicates?: number;
  pending_jobs?: number;
  risk_signals_detected?: string[];
  match_score?: number;
  generated_title?: string;
  missing_fields?: string[];
  company_status?: string;
  verification_status?: string;
}

export interface AiHealthReport {
  timestamp: string;
  total_latency_ms: number;
  agents: Record<string, AgentHealthItem>;
}

export const adminJobAgentService = {
  async triggerScan() {
    const res = await axiosInstance.post('/admin/job-agent/run');
    return extractData<any>(res);
  },

  async getStatus() {
    const res = await axiosInstance.get('/admin/job-agent/status');
    return extractData<any>(res);
  },

  async getPendingJobs(page = 1, size = 20): Promise<{ total: number; jobs: DiscoveredJob[] }> {

    const res = await axiosInstance.get('/admin/job-agent/pending', { params: { page, size } });
    return extractData<{ total: number; jobs: DiscoveredJob[] }>(res);
  },

  async approveJob(jobId: number) {
    const res = await axiosInstance.put(`/admin/job-agent/approve/${jobId}`);
    return extractData<any>(res);
  },

  async rejectJob(jobId: number) {
    const res = await axiosInstance.put(`/admin/job-agent/reject/${jobId}`);
    return extractData<any>(res);
  },

  async getAuditLogs(limit = 50): Promise<AuditLogItem[]> {
    const res = await axiosInstance.get('/admin/audit-logs', { params: { limit } });
    return extractData<AuditLogItem[]>(res);
  },

  async getAiHealth(): Promise<AiHealthReport> {
    const res = await axiosInstance.get('/admin/ai/health');
    return extractData<AiHealthReport>(res);
  },

  async testAgent(agentId: string): Promise<AgentHealthItem> {
    const res = await axiosInstance.post(`/admin/ai/test/${agentId}`);
    return extractData<AgentHealthItem>(res);
  },
};
