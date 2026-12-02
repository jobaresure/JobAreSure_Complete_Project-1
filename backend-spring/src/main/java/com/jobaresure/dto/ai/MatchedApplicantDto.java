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
public class MatchedApplicantDto {
    private Long id;
    private String status;

    @JsonProperty("cover_letter")
    private String coverLetter;

    @JsonProperty("applied_at")
    private String appliedAt;

    private ApplicantInfo applicant;

    @JsonProperty("ai_match")
    private CandidateMatchAnalysisDto aiMatch;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ApplicantInfo {
        private Long id;
        private String name;
        private String email;
        private String phone;
        private String education;
        private List<String> skills;

        @JsonProperty("experience_years")
        private Double experienceYears;

        private String location;
    }
}
