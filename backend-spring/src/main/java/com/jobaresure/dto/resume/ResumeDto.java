package com.jobaresure.dto.resume;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumeDto {
    private Long id;
    private String title;
    private String template;
    
    @JsonProperty("resume_data")
    private Object resumeData;

    @JsonProperty("resume_file")
    private String resumeFile;

    private Double score;
    private List<String> suggestions;

    @JsonProperty("generated_at")
    private LocalDateTime generatedAt;

    @JsonProperty("updated_at")
    private LocalDateTime updatedAt;
}
