package com.jobaresure.dto;


import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApplyJobRequest {

    @NotBlank(message = "Job ID is required")
    private String jobId;

    /** Optional — falls back to the applicant's profile resume when omitted. */
    private String resumeUrl;

    private String coverLetter;
}

