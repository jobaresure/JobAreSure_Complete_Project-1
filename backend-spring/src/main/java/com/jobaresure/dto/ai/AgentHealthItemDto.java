package com.jobaresure.dto.ai;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AgentHealthItemDto {
    private String status;

    @JsonProperty("latency_ms")
    private Long latencyMs;

    @JsonProperty("validation_passed")
    private Boolean validationPassed;

    private String details;
    private String error;
    private Double score;
    private String grade;

    @JsonProperty("sample_output")
    private String sampleOutput;

    @JsonProperty("jobs_discovered")
    private Integer jobsDiscovered;

    private Integer duplicates;

    @JsonProperty("pending_jobs")
    private Integer pendingJobs;

    @JsonProperty("risk_signals_detected")
    private List<String> riskSignalsDetected;

    @JsonProperty("match_score")
    private Double matchScore;

    @JsonProperty("generated_title")
    private String generatedTitle;

    @JsonProperty("missing_fields")
    private List<String> missingFields;

    @JsonProperty("company_status")
    private String companyStatus;

    @JsonProperty("verification_status")
    private String verificationStatus;
}
