package com.jobaresure.dto.resume;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

import java.util.List;

@Data
public class GenerateSummaryRequest {
    @JsonProperty("target_job_title")
    private String targetJobTitle;

    private List<String> skills;
    private String education;

    @JsonProperty("experience_years")
    private Integer experienceYears;
}
