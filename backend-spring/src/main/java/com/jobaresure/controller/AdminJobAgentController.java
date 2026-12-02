package com.jobaresure.controller;

import com.jobaresure.dto.ApiResponse;
import com.jobaresure.dto.ai.*;
import com.jobaresure.service.AiService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Admin Job Agent & AI Monitoring", description = "Automated Job Scanning, Pending Job Audits, Audit Logs and AI Agent Health")
public class AdminJobAgentController {

    private final AiService aiService;

    @PostMapping("/job-agent/run")
    @Operation(summary = "Trigger job scanner agent")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerScan() {
        return ResponseEntity.ok(ApiResponse.success("Job scan triggered", aiService.triggerScan()));
    }

    @GetMapping("/job-agent/status")
    @Operation(summary = "Get job agent scheduler and service status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getJobAgentStatus() {
        return ResponseEntity.ok(ApiResponse.success("Job agent status retrieved", aiService.getJobAgentStatus()));
    }


    @GetMapping("/job-agent/pending")
    @Operation(summary = "Get pending discovered jobs")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPendingJobs(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.success("Pending jobs retrieved", aiService.getPendingJobs(page, size)));
    }

    @PutMapping("/job-agent/approve/{jobId}")
    @Operation(summary = "Approve discovered job")
    public ResponseEntity<ApiResponse<Map<String, Object>>> approveJob(@PathVariable Long jobId) {
        return ResponseEntity.ok(ApiResponse.success("Job approved", aiService.approveJob(jobId)));
    }

    @PutMapping("/job-agent/reject/{jobId}")
    @Operation(summary = "Reject discovered job")
    public ResponseEntity<ApiResponse<Map<String, Object>>> rejectJob(@PathVariable Long jobId) {
        return ResponseEntity.ok(ApiResponse.success("Job rejected", aiService.rejectJob(jobId)));
    }

    @GetMapping("/audit-logs")
    @Operation(summary = "Get system audit logs")
    public ResponseEntity<ApiResponse<List<AuditLogDto>>> getAuditLogs(@RequestParam(defaultValue = "50") int limit) {
        return ResponseEntity.ok(ApiResponse.success("Audit logs retrieved", aiService.getAuditLogs(limit)));
    }

    @GetMapping("/ai/health")
    @Operation(summary = "Get AI agents health status report")
    public ResponseEntity<ApiResponse<AiHealthReportDto>> getAiHealth() {
        return ResponseEntity.ok(ApiResponse.success("AI health report retrieved", aiService.getAiHealth()));
    }

    @PostMapping("/ai/test/{agentId}")
    @Operation(summary = "Test specific AI agent health and output")
    public ResponseEntity<ApiResponse<AgentHealthItemDto>> testAgent(@PathVariable String agentId) {
        return ResponseEntity.ok(ApiResponse.success("Agent test completed", aiService.testAgent(agentId)));
    }
}
