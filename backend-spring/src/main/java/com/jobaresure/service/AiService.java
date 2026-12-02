package com.jobaresure.service;

import com.jobaresure.dto.ai.*;

import java.util.List;
import java.util.Map;

public interface AiService {
    AiJobDto generateJobFromPrompt(AiGenerateJobRequest request);
    QualityAuditResultDto auditJobQuality(Map<String, Object> jobData);
    List<MatchedApplicantDto> getMatchedCandidates(String jobId);
    Map<String, Object> triggerScan();
    Map<String, Object> getJobAgentStatus();
    Map<String, Object> getPendingJobs(int page, int size);

    Map<String, Object> approveJob(Long jobId);
    Map<String, Object> rejectJob(Long jobId);
    List<AuditLogDto> getAuditLogs(int limit);
    AiHealthReportDto getAiHealth();
    AgentHealthItemDto testAgent(String agentId);
}
