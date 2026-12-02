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
public class CandidateMatchAnalysisDto {
    @JsonProperty("match_score")
    private Integer matchScore;

    @JsonProperty("matched_skills")
    private List<String> matchedSkills;

    @JsonProperty("missing_skills")
    private List<String> missingSkills;

    @JsonProperty("relevant_experience")
    private String relevantExperience;

    @JsonProperty("potential_gaps")
    private String potentialGaps;

    private String explanation;
}
