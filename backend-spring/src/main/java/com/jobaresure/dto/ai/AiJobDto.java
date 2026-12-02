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
public class AiJobDto {
    private String title;
    private String category;
    private String description;
    private String requirements;
    private List<String> skills;

    @JsonProperty("experience_min")
    private Integer experienceMin;

    @JsonProperty("experience_max")
    private Integer experienceMax;

    @JsonProperty("salary_min")
    private Double salaryMin;

    @JsonProperty("salary_max")
    private Double salaryMax;

    private String location;

    @JsonProperty("employment_type")
    private String employmentType;
}
