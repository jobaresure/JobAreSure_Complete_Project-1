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
public class QualityAuditResultDto {
    private Integer score;
    private String grade;

    @JsonProperty("missing_fields")
    private List<String> missingFields;

    private List<String> warnings;
    private List<String> suggestions;
    private Boolean passed;
}
