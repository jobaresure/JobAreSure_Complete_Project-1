package com.jobaresure.service;

import com.jobaresure.dto.resume.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;

public interface ResumeService {
    List<ResumeDto> getResumesForUser(UUID userId);
    ResumeDto getResumeById(Long id, UUID userId);
    ResumeDto createResume(UUID userId, CreateResumeRequest request);
    ResumeDto updateResume(Long id, UUID userId, CreateResumeRequest request);
    void deleteResume(Long id, UUID userId);
    ResumeDto duplicateResume(Long id, UUID userId);
    Map<String, Object> generateSummary(GenerateSummaryRequest request);
    Map<String, Object> polishSection(PolishSectionRequest request);
    Map<String, Object> auditAts(AtsAuditRequest request);
    Map<String, Object> tailorResume(TailorResumeRequest request);
    Map<String, Object> uploadAndExtract(MultipartFile file);
    byte[] generatePdf(Long id, UUID userId);
    byte[] generatePdfFromData(Object resumeData, String template);

    // ResumeBuddy Workflow Endpoints
    Map<String, Object> transcribeAudio(MultipartFile file);
    Map<String, Object> extractFromText(String text, String targetRole);
    Map<String, Object> generateEnhancedResume(Object resumeData, String targetRole, String template);
    byte[] generateDocx(Long id, UUID userId);
    byte[] generateDocxFromData(Object resumeData);
}
