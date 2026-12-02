package com.jobaresure.dto.resume;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class TailorResumeRequest {
    @JsonProperty("resume_id")
    private Long resumeId;

    @JsonProperty("resume_data")
    private Object resumeData;

    @JsonProperty("job_title")
    private String jobTitle;

    @JsonProperty("job_description")
    private String jobDescription;
}
