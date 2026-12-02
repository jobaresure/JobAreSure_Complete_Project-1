package com.jobaresure.dto.ai;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AiHealthReportDto {
    private String timestamp;

    @JsonProperty("total_latency_ms")
    private Long totalLatencyMs;

    private Map<String, AgentHealthItemDto> agents;
}
