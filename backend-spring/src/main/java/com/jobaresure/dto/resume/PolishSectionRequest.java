package com.jobaresure.dto.resume;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class PolishSectionRequest {
    private String section;
    private String content;

    @JsonProperty("target_job_title")
    private String targetJobTitle;

    private String context;
}
