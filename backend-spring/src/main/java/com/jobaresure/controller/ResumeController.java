package com.jobaresure.controller;

import com.jobaresure.dto.ApiResponse;
import com.jobaresure.dto.resume.*;
import com.jobaresure.security.SecurityUtils;
import com.jobaresure.service.ResumeService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/resume")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Resume AI", description = "Resume builder, ATS scoring, AI summary generation, speech transcription, NLP extraction, tailoring & PDF/DOCX export")
public class ResumeController {

    private final ResumeService resumeService;

    @GetMapping
    @Operation(summary = "Get all resumes for the authenticated user")
    public ResponseEntity<ApiResponse<List<ResumeDto>>> getResumes() {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(ApiResponse.success("Resumes retrieved", resumeService.getResumesForUser(userId)));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get resume by ID")
    public ResponseEntity<ApiResponse<ResumeDto>> getResumeById(@PathVariable Long id) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(ApiResponse.success("Resume retrieved", resumeService.getResumeById(id, userId)));
    }

    @PostMapping
    @Operation(summary = "Create a new resume")
    public ResponseEntity<ApiResponse<ResumeDto>> createResume(@RequestBody CreateResumeRequest request) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Resume created", resumeService.createResume(userId, request)));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing resume")
    public ResponseEntity<ApiResponse<ResumeDto>> updateResume(
            @PathVariable Long id, @RequestBody CreateResumeRequest request) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(ApiResponse.success("Resume updated", resumeService.updateResume(id, userId, request)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a resume")
    public ResponseEntity<ApiResponse<Void>> deleteResume(@PathVariable Long id) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        resumeService.deleteResume(id, userId);
        return ResponseEntity.ok(ApiResponse.success("Resume deleted successfully"));
    }

    @PostMapping("/{id}/duplicate")
    @Operation(summary = "Duplicate a resume")
    public ResponseEntity<ApiResponse<ResumeDto>> duplicateResume(@PathVariable Long id) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        return ResponseEntity.ok(ApiResponse.success("Resume duplicated", resumeService.duplicateResume(id, userId)));
    }

    @PostMapping("/transcribe")
    @Operation(summary = "Transcribe recorded audio file to text via Whisper Speech-to-Text")
    public ResponseEntity<ApiResponse<Map<String, Object>>> transcribeAudio(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(ApiResponse.success("Audio transcribed", resumeService.transcribeAudio(file)));
    }

    @PostMapping("/extract")
    @Operation(summary = "Extract structured Resume Data from free-form text or transcript")
    public ResponseEntity<ApiResponse<Map<String, Object>>> extractFromText(@RequestBody Map<String, String> body) {
        String text = body.get("text");
        String targetRole = body.get("targetRole");
        return ResponseEntity.ok(ApiResponse.success("Resume data extracted", resumeService.extractFromText(text, targetRole)));
    }

    @PostMapping("/generate")
    @Operation(summary = "AI generate & enhance resume structure based on target role")
    public ResponseEntity<ApiResponse<Map<String, Object>>> generateEnhancedResume(@RequestBody Map<String, Object> body) {
        Object resumeData = body.get("resumeData");
        String targetRole = (String) body.get("targetRole");
        String template = (String) body.get("template");

        if (resumeData != null) {
            return ResponseEntity.ok(ApiResponse.success("Resume generated", resumeService.generateEnhancedResume(resumeData, targetRole, template)));
        } else {
            // Backward compatibility for summary generation payload
            GenerateSummaryRequest req = new GenerateSummaryRequest();
            req.setTargetJobTitle(targetRole);
            return ResponseEntity.ok(ApiResponse.success("Summary generated", resumeService.generateSummary(req)));
        }
    }

    @PostMapping("/polish")
    @Operation(summary = "AI polish a resume section")
    public ResponseEntity<ApiResponse<Map<String, Object>>> polishSection(
            @RequestBody PolishSectionRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Section polished", resumeService.polishSection(request)));
    }

    @PostMapping("/ats")
    @Operation(summary = "Perform ATS audit analysis on resume data")
    public ResponseEntity<ApiResponse<Map<String, Object>>> auditAts(
            @RequestBody AtsAuditRequest request) {
        return ResponseEntity.ok(ApiResponse.success("ATS audit completed", resumeService.auditAts(request)));
    }

    @PostMapping("/tailor")
    @Operation(summary = "Tailor resume for a target job description")
    public ResponseEntity<ApiResponse<Map<String, Object>>> tailorResume(
            @RequestBody TailorResumeRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Resume tailored", resumeService.tailorResume(request)));
    }

    @PostMapping("/upload")
    @Operation(summary = "Upload resume file and extract structured data")
    public ResponseEntity<ApiResponse<Map<String, Object>>> uploadAndExtract(
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(ApiResponse.success("Resume extracted", resumeService.uploadAndExtract(file)));
    }

    @PostMapping("/{id}/pdf")
    @Operation(summary = "Download generated PDF for resume")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        byte[] pdfBytes = resumeService.generatePdf(id, userId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "resume_" + id + ".pdf");
        headers.setContentLength(pdfBytes.length);

        return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
    }

    @PostMapping("/{id}/docx")
    @Operation(summary = "Download generated DOCX for resume")
    public ResponseEntity<byte[]> downloadDocx(@PathVariable Long id) {
        UUID userId = SecurityUtils.getCurrentUser().getId();
        byte[] docxBytes = resumeService.generateDocx(id, userId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
        headers.setContentDispositionFormData("attachment", "resume_" + id + ".docx");
        headers.setContentLength(docxBytes.length);

        return new ResponseEntity<>(docxBytes, headers, HttpStatus.OK);
    }

    @PostMapping("/docx")
    @Operation(summary = "Generate and download DOCX from raw resume data")
    public ResponseEntity<byte[]> downloadDocxFromData(@RequestBody Map<String, Object> body) {
        Object resumeData = body.getOrDefault("resumeData", body);
        byte[] docxBytes = resumeService.generateDocxFromData(resumeData);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.wordprocessingml.document"));
        headers.setContentDispositionFormData("attachment", "resume.docx");
        headers.setContentLength(docxBytes.length);

        return new ResponseEntity<>(docxBytes, headers, HttpStatus.OK);
    }
}
