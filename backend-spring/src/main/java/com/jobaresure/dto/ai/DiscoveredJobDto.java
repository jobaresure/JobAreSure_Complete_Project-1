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
public class DiscoveredJobDto {
    private Long id;
    private String title;
    private String category;
    private String location;
    private String description;
    private List<String> skills;

    @JsonProperty("salary_min")
    private Double salaryMin;

    @JsonProperty("salary_max")
    private Double salaryMax;

    @JsonProperty("experience_min")
    private Integer experienceMin;

    @JsonProperty("experience_max")
    private Integer experienceMax;

    private String status;

    @JsonProperty("company_name")
    private String companyName;

    @JsonProperty("posted_at")
    private String postedAt;

    @JsonProperty("source_type")
    private String sourceType;

    @JsonProperty("source_name")
    private String sourceName;

    @JsonProperty("source_url")
    private String sourceUrl;

    @JsonProperty("external_job_id")
    private String externalJobId;

    @JsonProperty("verification_status")
    private String verificationStatus;

    @JsonProperty("risk_status")
    private String riskStatus;

    @JsonProperty("risk_signals")
    private List<String> riskSignals;

    @JsonProperty("quality_score")
    private Integer qualityScore;
}
