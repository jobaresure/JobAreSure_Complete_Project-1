package com.jobaresure.dto.resume;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class AtsAuditRequest {
    @JsonProperty("resume_data")
    private Object resumeData;

    @JsonProperty("target_job_title")
    private String targetJobTitle;
}
