package com.jobaresure.dto.resume;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
public class CreateResumeRequest {
    private String title;
    private String template;
    
    @JsonProperty("resume_data")
    private Object resumeData;
}
