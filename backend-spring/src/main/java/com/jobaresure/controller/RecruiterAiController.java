package com.jobaresure.controller;

import com.jobaresure.dto.ApiResponse;
import com.jobaresure.dto.ai.*;
import com.jobaresure.service.AiService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Recruiter AI", description = "AI Job Generation, Quality Auditing, and Candidate Matching")
public class RecruiterAiController {

    private final AiService aiService;

    @PostMapping("/jobs/ai-generate")
    @Operation(summary = "Generate job description details from prompt")
    public ResponseEntity<ApiResponse<AiJobDto>> generateJobFromPrompt(@RequestBody AiGenerateJobRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Job generated successfully", aiService.generateJobFromPrompt(request)));
    }

    @PostMapping("/jobs/ai-audit")
    @Operation(summary = "Audit job post quality and completeness")
    public ResponseEntity<ApiResponse<QualityAuditResultDto>> auditJobQuality(@RequestBody Map<String, Object> jobData) {
        return ResponseEntity.ok(ApiResponse.success("Job quality audit completed", aiService.auditJobQuality(jobData)));
    }

    @GetMapping("/applications/job/{jobId}/matched-candidates")
    @Operation(summary = "Get AI matched applicants for a specific job")
    public ResponseEntity<ApiResponse<List<MatchedApplicantDto>>> getMatchedCandidates(@PathVariable String jobId) {
        return ResponseEntity.ok(ApiResponse.success("Matched candidates retrieved", aiService.getMatchedCandidates(jobId)));
    }
}
