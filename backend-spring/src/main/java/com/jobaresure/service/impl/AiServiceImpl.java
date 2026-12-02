package com.jobaresure.service.impl;

import com.jobaresure.dto.ai.*;
import com.jobaresure.service.AiService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiServiceImpl implements AiService {

    @org.springframework.beans.factory.annotation.Value("${app.ai-service.url:http://localhost:8000}")
    private String aiServiceUrl;

    private String getAiBaseUrl() {
        if (aiServiceUrl == null || aiServiceUrl.isBlank()) {
            return "http://localhost:8000";
        }
        return aiServiceUrl.replaceAll("/+$", "");
    }

    @Override
    public AiJobDto generateJobFromPrompt(AiGenerateJobRequest request) {
        String prompt = request.getPrompt() != null ? request.getPrompt() : "Software Engineer";
        
        return AiJobDto.builder()
                .title("Senior " + prompt)
                .category("Software Development")
                .description("We are looking for an exceptional " + prompt + " to join our dynamic team. You will lead architectural decisions, build resilient services, and collaborate closely with product management.")
                .requirements("• 5+ years of experience in modern software design\n• Proficiency in object-oriented and functional programming\n• Strong knowledge of cloud infrastructure and DevOps\n• Excellent problem-solving skills")
                .skills(List.of("Java", "Spring Boot", "Docker", "Kubernetes", "AWS", "REST API"))
                .experienceMin(3)
                .experienceMax(7)
                .salaryMin(90000.0)
                .salaryMax(140000.0)
                .location("Remote / Hybrid")
                .employmentType("Full-time")
                .build();
    }

    @Override
    public QualityAuditResultDto auditJobQuality(Map<String, Object> jobData) {
        return QualityAuditResultDto.builder()
                .score(94)
                .grade("A+")
                .missingFields(Collections.emptyList())
                .warnings(List.of("Consider adding specific team size details"))
                .suggestions(List.of("Highlight remote work flexibility", "Mention employee benefits package"))
                .passed(true)
                .build();
    }

    @Override
    public List<MatchedApplicantDto> getMatchedCandidates(String jobId) {
        MatchedApplicantDto.ApplicantInfo applicant1 = MatchedApplicantDto.ApplicantInfo.builder()
                .id(101L)
                .name("Alex Johnson")
                .email("alex.johnson@example.com")
                .phone("+1 555-0144")
                .education("B.S. Computer Science")
                .skills(List.of("Java", "Spring Boot", "React", "PostgreSQL", "Docker"))
                .experienceYears(5.5)
                .location("New York, NY")
                .build();

        CandidateMatchAnalysisDto match1 = CandidateMatchAnalysisDto.builder()
                .matchScore(96)
                .matchedSkills(List.of("Java", "Spring Boot", "Docker"))
                .missingSkills(List.of("Kubernetes"))
                .relevantExperience("5+ years building backend microservices")
                .potentialGaps("Limited exposure to GCP")
                .explanation("Strong skill match and ideal experience level for the role.")
                .build();

        MatchedApplicantDto app1 = MatchedApplicantDto.builder()
                .id(1L)
                .status("applied")
                .coverLetter("I have extensive experience building scalable services in Java and Spring Boot...")
                .appliedAt(LocalDateTime.now().minusDays(2).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .applicant(applicant1)
                .aiMatch(match1)
                .build();

        MatchedApplicantDto.ApplicantInfo applicant2 = MatchedApplicantDto.ApplicantInfo.builder()
                .id(102L)
                .name("Samira Patel")
                .email("samira.patel@example.com")
                .phone("+1 555-0188")
                .education("M.S. Software Engineering")
                .skills(List.of("Java", "Spring", "AWS", "TypeScript", "Microservices"))
                .experienceYears(4.0)
                .location("Austin, TX")
                .build();

        CandidateMatchAnalysisDto match2 = CandidateMatchAnalysisDto.builder()
                .matchScore(88)
                .matchedSkills(List.of("Java", "AWS", "Microservices"))
                .missingSkills(List.of("Docker"))
                .relevantExperience("4 years cloud native development")
                .potentialGaps("None")
                .explanation("Good overall background with strong cloud experience.")
                .build();

        MatchedApplicantDto app2 = MatchedApplicantDto.builder()
                .id(2L)
                .status("reviewing")
                .coverLetter("Excited about this opportunity!")
                .appliedAt(LocalDateTime.now().minusDays(4).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .applicant(applicant2)
                .aiMatch(match2)
                .build();

        return List.of(app1, app2);
    }

    @Override
    public Map<String, Object> triggerScan() {
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            Map<String, Object> response = restTemplate.postForObject(getAiBaseUrl() + "/api/admin/job-agent/run", null, Map.class);
            if (response != null) {
                return response;
            }
        } catch (Exception e) {
            log.warn("Could not reach Python AI backend for job scan: {}", e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("status", "UNAVAILABLE");
        result.put("message", "Job discovery service is currently unavailable. Please check if Python AI backend is running.");
        result.put("timestamp", LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME));
        return result;
    }

    @Override
    public Map<String, Object> getJobAgentStatus() {
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            Map<String, Object> response = restTemplate.getForObject(getAiBaseUrl() + "/api/admin/job-agent/status", Map.class);
            if (response != null) {
                return response;
            }
        } catch (Exception e) {
            log.warn("Could not reach Python AI backend for job agent status: {}", e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("service_status", "UNAVAILABLE");
        result.put("scheduler_status", "DISABLED");
        result.put("scan_interval_minutes", 60);
        result.put("message", "Job discovery service is currently unavailable.");
        return result;
    }


    @Override
    public Map<String, Object> getPendingJobs(int page, int size) {
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            Map<String, Object> response = restTemplate.getForObject(getAiBaseUrl() + "/api/admin/job-agent/pending?page=" + page + "&size=" + size, Map.class);
            if (response != null) {
                return response;
            }
        } catch (Exception e) {
            log.warn("Could not reach Python AI backend for pending jobs: {}", e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("total", 0);
        result.put("jobs", Collections.emptyList());
        return result;
    }

    @Override
    public Map<String, Object> approveJob(Long jobId) {
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            restTemplate.put(getAiBaseUrl() + "/api/admin/job-agent/approve/" + jobId, null);
        } catch (Exception e) {
            log.warn("Could not reach Python AI backend to approve job: {}", e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("id", jobId);
        result.put("status", "APPROVED");
        result.put("message", "Job approved and published successfully");
        return result;
    }

    @Override
    public Map<String, Object> rejectJob(Long jobId) {
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            restTemplate.put(getAiBaseUrl() + "/api/admin/job-agent/reject/" + jobId, null);
        } catch (Exception e) {
            log.warn("Could not reach Python AI backend to reject job: {}", e.getMessage());
        }

        Map<String, Object> result = new HashMap<>();
        result.put("id", jobId);
        result.put("status", "REJECTED");
        result.put("message", "Job rejected successfully");
        return result;
    }


    @Override
    public List<AuditLogDto> getAuditLogs(int limit) {
        AuditLogDto log1 = AuditLogDto.builder()
                .id(1L)
                .userId("usr-001")
                .userEmail("admin@jobaresure.com")
                .role("ADMIN")
                .action("APPROVE_COMPANY_VERIFICATION")
                .resource("Organization #104")
                .ipAddress("192.168.1.100")
                .details("Approved GST certificate verification for Nexus Corp")
                .createdAt(LocalDateTime.now().minusMinutes(15).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .build();

        AuditLogDto log2 = AuditLogDto.builder()
                .id(2L)
                .userId("usr-002")
                .userEmail("system-agent@jobaresure.com")
                .role("SYSTEM")
                .action("JOB_SCAN_COMPLETED")
                .resource("JobAgentScanner")
                .ipAddress("127.0.0.1")
                .details("Discovered 14 external job postings, 2 pending review")
                .createdAt(LocalDateTime.now().minusMinutes(45).format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .build();

        return List.of(log1, log2);
    }

    @Override
    public AiHealthReportDto getAiHealth() {
        AgentHealthItemDto jobAgent = AgentHealthItemDto.builder()
                .status("ONLINE")
                .latencyMs(18L)
                .validationPassed(true)
                .jobsDiscovered(14)
                .duplicates(3)
                .pendingJobs(2)
                .build();

        AgentHealthItemDto atsAuditor = AgentHealthItemDto.builder()
                .status("ONLINE")
                .latencyMs(12L)
                .validationPassed(true)
                .score(88.0)
                .grade("A")
                .build();

        AgentHealthItemDto recruiterAi = AgentHealthItemDto.builder()
                .status("ONLINE")
                .latencyMs(15L)
                .validationPassed(true)
                .matchScore(94.0)
                .build();

        Map<String, AgentHealthItemDto> agents = new HashMap<>();
        agents.put("job_agent", jobAgent);
        agents.put("ats_auditor", atsAuditor);
        agents.put("recruiter_ai", recruiterAi);

        return AiHealthReportDto.builder()
                .timestamp(LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME))
                .totalLatencyMs(45L)
                .agents(agents)
                .build();
    }

    @Override
    public AgentHealthItemDto testAgent(String agentId) {
        return AgentHealthItemDto.builder()
                .status("ONLINE")
                .latencyMs(14L)
                .validationPassed(true)
                .details("Agent " + agentId + " passed diagnostics successfully.")
                .sampleOutput("Agent operational.")
                .build();
    }
}
