package com.jobaresure.dto.ai;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuditLogDto {
    private Long id;

    @JsonProperty("user_id")
    private String userId;

    @JsonProperty("user_email")
    private String userEmail;

    private String role;
    private String action;
    private String resource;

    @JsonProperty("ip_address")
    private String ipAddress;

    private String details;

    @JsonProperty("created_at")
    private String createdAt;
}
