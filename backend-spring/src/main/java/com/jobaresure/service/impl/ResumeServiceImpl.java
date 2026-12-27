package com.jobaresure.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobaresure.dto.resume.*;
import com.jobaresure.entity.ResumeEntity;
import com.jobaresure.exception.ResourceNotFoundException;
import com.jobaresure.repository.ResumeRepository;
import com.jobaresure.service.ResumeService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResumeServiceImpl implements ResumeService {

    private static final Set<String> ALLOWED_TEMPLATES = Set.of("modern_ats", "classic", "developer", "fresher");

    private static final Set<String> NON_NAME_WORDS = Set.of(
            "a", "an", "the", "studying", "looking", "working", "pursuing", "graduating",
            "fresher", "student", "developer", "engineer", "designer", "analyst", "manager",
            "experienced", "motivated", "skilled", "interested", "seeking", "software",
            "frontend", "backend", "fullstack", "full", "stack", "python", "java", "data",
            "machine", "learning", "artificial", "intelligence", "computer", "science",
            "from", "at", "in", "with", "currently", "passionate", "based", "living",
            "located", "certified", "good", "strong", "completed", "doing", "having",
            "known", "know", "here", "there", "also", "very", "and", "or", "is", "are",
            "was", "were", "email", "phone", "mobile", "location", "address", "resume",
            "curriculum", "vitae", "cv", "bio", "profile", "summary", "objective", "skills",
            "education", "experience", "projects", "contact", "details", "name", "hi", "hello"
    );

    private static final List<String> KNOWN_SKILLS = List.of(
            "Python", "Java", "JavaScript", "TypeScript", "C++", "C#", "C", "PHP", "Ruby",
            "Go", "Rust", "Kotlin", "Swift", "SQL", "HTML", "CSS",
            "React", "Angular", "Vue", "Next.js", "Node.js", "Express", "Spring Boot",
            "Django", "Flask", "FastAPI", "Tailwind CSS", "Bootstrap", "Redux", "GraphQL",
            "Machine Learning", "Deep Learning", "Artificial Intelligence", "NLP",
            "Computer Vision", "TensorFlow", "PyTorch", "Keras", "Scikit-Learn", "Pandas",
            "NumPy", "OpenCV", "PostgreSQL", "MySQL", "MongoDB", "SQLite", "Redis",
            "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Linux", "Git", "GitHub", "CI/CD",
            "REST API", "Microservices", "Agile", "Scrum", "Frontend Development",
            "Backend Development", "Problem Solving", "Teamwork", "Communication", "Leadership"
    );

    private final ResumeRepository resumeRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.resume-ai.base-url:http://localhost:8000}")
    private String pythonAiBaseUrl;

    @Value("${app.resume-ai.connect-timeout-seconds:10}")
    private int connectTimeoutSeconds = 10;

    @Value("${app.resume-ai.transcribe-timeout-seconds:300}")
    private int transcribeTimeoutSeconds = 300;

    @Override
    @Transactional(readOnly = true)
    public List<ResumeDto> getResumesForUser(UUID userId) {
        return resumeRepository.findByUserIdOrderByIdDesc(userId)
                .stream()
                .map(this::mapToDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeDto getResumeById(Long id, UUID userId) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));
        return mapToDto(entity);
    }

    @Override
    @Transactional
    public ResumeDto createResume(UUID userId, CreateResumeRequest request) {
        Map<String, Object> normalizedData = toMutableMap(request.getResumeData());
        String template = normalizeTemplate(
                request.getTemplate() != null ? request.getTemplate() : strVal(normalizedData.get("template"))
        );
        normalizedData.put("template", template);

        Map<String, Object> audit = computeAtsAudit(normalizedData);
        double score = ((Number) audit.get("score")).doubleValue();
        List<String> suggestions = asStringList(audit.get("suggestions"));

        String dataJson = serializeJson(normalizedData);
        ResumeEntity entity = ResumeEntity.builder()
                .userId(userId)
                .title(request.getTitle() != null && !request.getTitle().isBlank() ? request.getTitle().trim() : "My Resume")
                .template(template)
                .resumeDataJson(dataJson)
                .score(score)
                .suggestionsJson(serializeJson(suggestions))
                .build();

        ResumeEntity saved = resumeRepository.save(entity);
        return mapToDto(saved);
    }

    @Override
    @Transactional
    public ResumeDto updateResume(Long id, UUID userId, CreateResumeRequest request) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            entity.setTitle(request.getTitle().trim());
        }
        if (request.getResumeData() != null) {
            Map<String, Object> normalizedData = toMutableMap(request.getResumeData());
            String template = normalizeTemplate(
                    request.getTemplate() != null ? request.getTemplate()
                            : (normalizedData.get("template") != null ? strVal(normalizedData.get("template")) : entity.getTemplate())
            );
            normalizedData.put("template", template);
            entity.setTemplate(template);
            entity.setResumeDataJson(serializeJson(normalizedData));

            Map<String, Object> audit = computeAtsAudit(normalizedData);
            entity.setScore(((Number) audit.get("score")).doubleValue());
            entity.setSuggestionsJson(serializeJson(asStringList(audit.get("suggestions"))));
        } else if (request.getTemplate() != null) {
            entity.setTemplate(normalizeTemplate(request.getTemplate()));
        }

        ResumeEntity updated = resumeRepository.save(entity);
        return mapToDto(updated);
    }

    @Override
    @Transactional
    public void deleteResume(Long id, UUID userId) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));
        resumeRepository.delete(entity);
    }

    @Override
    @Transactional
    public ResumeDto duplicateResume(Long id, UUID userId) {
        ResumeEntity original = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        ResumeEntity copy = ResumeEntity.builder()
                .userId(userId)
                .title(original.getTitle() + " (Copy)")
                .template(original.getTemplate())
                .resumeDataJson(original.getResumeDataJson())
                .score(original.getScore())
                .suggestionsJson(original.getSuggestionsJson())
                .build();

        ResumeEntity saved = resumeRepository.save(copy);
        return mapToDto(saved);
    }

    @Override
    public Map<String, Object> generateSummary(GenerateSummaryRequest request) {
        String title = request.getTargetJobTitle() != null && !request.getTargetJobTitle().isBlank()
                ? request.getTargetJobTitle().trim() : "Professional";
        String skillsStr = request.getSkills() != null && !request.getSkills().isEmpty()
                ? String.join(", ", request.getSkills()) : "";
        String education = request.getEducation() != null ? request.getEducation().trim() : "";
        Integer yrs = request.getExperienceYears();

        StringBuilder sb = new StringBuilder("Results-driven ").append(title);
        if (yrs != null && yrs > 0) {
            sb.append(" with ").append(yrs).append(yrs == 1 ? " year" : " years").append(" of hands-on experience");
        }
        if (!education.isEmpty()) {
            sb.append(", holding qualifications in ").append(education);
        }
        if (!skillsStr.isEmpty()) {
            sb.append(", skilled in ").append(skillsStr);
        }
        sb.append(".");

        Map<String, Object> result = new HashMap<>();
        result.put("summary", sb.toString());
        result.put("target_job_title", title);
        return result;
    }

    @Override
    public Map<String, Object> polishSection(PolishSectionRequest request) {
        String orig = request.getContent() != null ? request.getContent().trim() : "";
        String section = request.getSection() != null ? request.getSection().trim().toLowerCase() : "summary";

        if (orig.isEmpty()) {
            Map<String, Object> emptyResult = new HashMap<>();
            emptyResult.put("original", "");
            emptyResult.put("polished", "");
            return emptyResult;
        }

        String polished;
        if ("summary".equals(section)) {
            polished = orig.replaceAll("(?i)\\b(i am|i have|responsible for)\\b", "Demonstrated expertise in");
            if (!polished.endsWith(".")) {
                polished += ".";
            }
        } else {
            List<String> lines = Arrays.stream(orig.split("\\r?\\n"))
                    .map(l -> l.trim().replaceFirst("^[•\\-*]\\s*", ""))
                    .filter(l -> !l.isEmpty())
                    .toList();
            StringBuilder sb = new StringBuilder();
            for (String line : lines) {
                if (sb.length() > 0) sb.append("\n");
                String sentence = line.endsWith(".") ? line : line + ".";
                sb.append("• ").append(Character.toUpperCase(sentence.charAt(0)))
                  .append(sentence.length() > 1 ? sentence.substring(1) : "");
            }
            polished = sb.toString();
        }

        Map<String, Object> result = new HashMap<>();
        result.put("original", orig);
        result.put("polished", polished);
        return result;
    }

    @Override
    public Map<String, Object> auditAts(AtsAuditRequest request) {
        Map<String, Object> data = toMutableMap(request.getResumeData());
        return computeAtsAudit(data);
    }

    @Override
    public Map<String, Object> tailorResume(TailorResumeRequest request) {
        Map<String, Object> data = new HashMap<>();
        if (request.getResumeId() != null) {
            resumeRepository.findById(request.getResumeId()).ifPresent(entity -> {
                Map<String, Object> loaded = deserializeJson(entity.getResumeDataJson(), Map.class);
                if (loaded != null) data.putAll(loaded);
            });
        }
        if (data.isEmpty() && request.getResumeData() != null) {
            data.putAll(toMutableMap(request.getResumeData()));
        }

        String title = request.getJobTitle() != null && !request.getJobTitle().isBlank()
                ? request.getJobTitle().trim() : "Target Position";
        String desc = request.getJobDescription() != null ? request.getJobDescription().toLowerCase() : "";

        List<String> userSkills = asStringList(data.get("skills"));
        Set<String> userSkillsLower = new HashSet<>();
        for (String s : userSkills) userSkillsLower.add(s.toLowerCase());

        List<String> matchedSkills = new ArrayList<>();
        for (String s : userSkills) {
            if (!desc.isEmpty() && containsWord(desc, s)) {
                matchedSkills.add(s);
            }
        }

        List<String> commonTargets = List.of("Python", "Java", "JavaScript", "React", "SQL", "REST API", "Docker", "AWS", "Agile", "Git", "Linux");
        List<String> missingKeywords = new ArrayList<>();
        for (String kw : commonTargets) {
            if (containsWord(desc, kw) && !userSkillsLower.contains(kw.toLowerCase())) {
                missingKeywords.add(kw);
            }
        }

        int matchScore = matchedSkills.isEmpty() ? (userSkills.isEmpty() ? 40 : 60) : Math.min(70 + matchedSkills.size() * 6, 95);
        String skillText = !matchedSkills.isEmpty() ? String.join(", ", matchedSkills.subList(0, Math.min(3, matchedSkills.size()))) : "relevant core skills";

        Map<String, Object> result = new HashMap<>();
        result.put("match_score", matchScore);
        result.put("matched_skills", matchedSkills);
        result.put("missing_keywords", missingKeywords.size() > 5 ? missingKeywords.subList(0, 5) : missingKeywords);
        result.put("tailored_summary", "Targeted professional aiming for the " + title + " role with strengths in " + skillText + ".");
        result.put("recommendations", List.of(
                matchedSkills.isEmpty() ? "Add skills matching the job description." : "Highlight your hands-on experience with " + matchedSkills.get(0) + ".",
                "Align project and experience descriptions with the role requirements."
        ));
        return result;
    }

    @Override
    public Map<String, Object> uploadAndExtract(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("No resume file was uploaded.");
        }
        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "resume.pdf";

        // Delegate to Python AI extraction service so real PDF/DOCX text is parsed without hardcoded fallbacks
        try {
            String boundary = "---" + UUID.randomUUID();
            byte[] fileBytes = file.getBytes();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            baos.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(("Content-Type: " + (file.getContentType() != null ? file.getContentType() : "application/octet-stream") + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(fileBytes);
            baos.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(cleanBaseUrl() + "/api/resume/upload"))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(baos.toByteArray()))
                    .timeout(Duration.ofSeconds(30))
                    .build();

            HttpResponse<String> resp = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                return objectMapper.readValue(resp.body(), Map.class);
            }
            log.warn("Python /api/resume/upload returned status {}: {}", resp.statusCode(), resp.body());
        } catch (Exception e) {
            log.warn("Python resume upload parser unavailable: {}", e.getMessage());
        }

        // Plain text fallback only — never fabricate candidate details like "John Doe"
        String lower = filename.toLowerCase();
        if (lower.endsWith(".txt")) {
            try {
                String content = new String(file.getBytes(), StandardCharsets.UTF_8);
                Map<String, Object> extracted = parseTextToStructuredResume(content, "");
                Map<String, Object> result = new HashMap<>();
                result.put("filename", filename);
                result.put("extracted_data", extracted);
                return result;
            } catch (IOException ignored) {
            }
        }

        throw new IllegalStateException("Resume file parsing service is currently unavailable. Please ensure the Python AI service is running.");
    }

    @Override
    public byte[] generatePdf(Long id, UUID userId) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        Map<String, Object> data = deserializeJson(entity.getResumeDataJson(), Map.class);
        if (data == null) {
            data = new HashMap<>();
        }
        String template = normalizeTemplate(
                entity.getTemplate() != null ? entity.getTemplate() : strVal(data.get("template"))
        );
        return generatePdfFromData(data, template);
    }

    @Override
    public byte[] generatePdfFromData(Object rawResumeData, String templateOverride) {
        Map<String, Object> data = toMutableMap(rawResumeData);
        String template = normalizeTemplate(
                templateOverride != null && !templateOverride.isBlank()
                        ? templateOverride
                        : strVal(data.get("template"))
        );
        data.put("template", template);

        // Try Python ReportLab service first for rich multi-template PDF rendering
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("resumeData", data);
            payload.put("template", template);
            String json = serializeJson(payload);

            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(cleanBaseUrl() + "/api/resume/pdf"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json != null ? json : "{}", StandardCharsets.UTF_8))
                    .timeout(Duration.ofSeconds(30))
                    .build();

            HttpResponse<byte[]> resp = client.send(request, HttpResponse.BodyHandlers.ofByteArray());
            if (resp.statusCode() == 200 && resp.body() != null && resp.body().length > 100) {
                return resp.body();
            }
            log.warn("Python /api/resume/pdf returned status {}", resp.statusCode());
        } catch (Exception e) {
            log.warn("Python PDF generator unavailable, using pure-Java PDF fallback: {}", e.getMessage());
        }

        // Pure-Java PDF fallback containing ALL real candidate data (never a blank dummy PDF!)
        return buildPureJavaPdf(data, template);
    }

    // ── ResumeBuddy Workflow Endpoints ──────────────────────────────────────────

    @Override
    public Map<String, Object> transcribeAudio(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("No audio file provided for transcription.");
        }

        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "audio.webm";
        long maxBytes = 25L * 1024L * 1024L;
        if (file.getSize() > maxBytes) {
            throw new IllegalArgumentException("Audio file exceeds the maximum size limit of 25 MB.");
        }

        int resolvedConnectTimeout = connectTimeoutSeconds > 0 ? connectTimeoutSeconds : 10;
        int resolvedTranscribeTimeout = transcribeTimeoutSeconds > 0 ? transcribeTimeoutSeconds : 300;
        long startedAt = System.currentTimeMillis();
        log.info("Processing speech-to-text for audio file: {}, size: {} bytes, timeout: {}s",
                filename, file.getSize(), resolvedTranscribeTimeout);

        try {
            String boundary = "---" + UUID.randomUUID();
            byte[] fileBytes = file.getBytes();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            baos.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(("Content-Type: " + (file.getContentType() != null ? file.getContentType() : "audio/webm") + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            baos.write(fileBytes);
            baos.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(resolvedConnectTimeout))
                    .build();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(cleanBaseUrl() + "/api/resume/transcribe"))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(baos.toByteArray()))
                    .timeout(Duration.ofSeconds(resolvedTranscribeTimeout))
                    .build();

            HttpResponse<String> resp = client.send(request, HttpResponse.BodyHandlers.ofString());
            long elapsedMs = System.currentTimeMillis() - startedAt;
            if (resp.statusCode() == 200) {
                log.info("Audio transcription completed for '{}' in {} ms", filename, elapsedMs);
                return objectMapper.readValue(resp.body(), Map.class);
            }

            String detail = extractPythonErrorDetail(resp.body(), "Whisper transcription failed with HTTP " + resp.statusCode());
            log.warn("Python /api/resume/transcribe returned status {} in {} ms: {}", resp.statusCode(), elapsedMs, detail);
            if (resp.statusCode() >= 400 && resp.statusCode() < 500) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.BAD_REQUEST, detail);
            }
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_GATEWAY, detail);
        } catch (org.springframework.web.server.ResponseStatusException rse) {
            throw rse;
        } catch (java.net.http.HttpTimeoutException hte) {
            log.error("Audio transcription timed out for '{}' after {}s", filename, resolvedTranscribeTimeout);
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.GATEWAY_TIMEOUT,
                    "Audio transcription timed out after " + resolvedTranscribeTimeout + " seconds. Please try a shorter recording or retry.");
        } catch (java.net.ConnectException ce) {
            log.error("Cannot connect to Python AI Whisper service at {}: {}", cleanBaseUrl(), ce.getMessage());
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                    "Speech transcription service is currently unavailable. Please ensure the Python AI Whisper service is running.");
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.INTERNAL_SERVER_ERROR,
                    "Audio transcription was interrupted.");
        } catch (Exception e) {
            log.error("Direct Python Whisper transcription failed for '{}': {}", filename, e.getMessage());
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_GATEWAY,
                    "Speech transcription failed: " + e.getMessage());
        }
    }

    private String extractPythonErrorDetail(String responseBody, String fallback) {
        if (responseBody == null || responseBody.isBlank()) return fallback;
        try {
            Map<String, Object> errMap = objectMapper.readValue(responseBody, Map.class);
            if (errMap.get("detail") != null) return String.valueOf(errMap.get("detail"));
            if (errMap.get("message") != null) return String.valueOf(errMap.get("message"));
        } catch (Exception ignored) {
        }
        return fallback;
    }

    @Override
    public Map<String, Object> extractFromText(String text, String targetRole) {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("Input text cannot be empty.");
        }

        log.info("Extracting structured resume data from input text length: {}, targetRole: {}", text.length(), targetRole);

        // Prefer Python NLP extractor for rich entity parsing + missing field analysis
        try {
            Map<String, Object> payload = new HashMap<>();
            payload.put("text", text);
            payload.put("targetRole", targetRole != null ? targetRole : "");
            String json = serializeJson(payload);

            HttpClient client = HttpClient.newHttpClient();
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(cleanBaseUrl() + "/api/resume/extract"))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json != null ? json : "{}", StandardCharsets.UTF_8))
                    .timeout(Duration.ofSeconds(15))
                    .build();

            HttpResponse<String> resp = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                Map<String, Object> pyResult = objectMapper.readValue(resp.body(), Map.class);
                if (pyResult != null && pyResult.containsKey("resumeData")) {
                    return pyResult;
                }
            }
        } catch (Exception e) {
            log.warn("Python extractor unavailable, using fixed Java extractor fallback: {}", e.getMessage());
        }

        Map<String, Object> resumeData = parseTextToStructuredResume(text, targetRole);
        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("resumeData", resumeData);
        return response;
    }

    @Override
    public Map<String, Object> generateEnhancedResume(Object rawResumeData, String targetRole, String template) {
        Map<String, Object> resumeData = toMutableMap(rawResumeData);
        Map<String, Object> pd = toMutableMap(resumeData.get("personal_details"));

        String role = (targetRole != null && !targetRole.isBlank())
                ? targetRole.trim()
                : strVal(pd.get("job_title"));
        if (!role.isEmpty() && strVal(pd.get("job_title")).isEmpty()) {
            pd.put("job_title", role);
        }
        resumeData.put("personal_details", pd);

        // Preserve user's submitted summary — only synthesize if completely blank
        String existingSummary = strVal(resumeData.get("summary"));
        if (existingSummary.isEmpty()) {
            List<String> skills = asStringList(resumeData.get("skills"));
            List<Map<String, Object>> education = asMapList(resumeData.get("education"));
            String degree = !education.isEmpty() ? strVal(education.get(0).get("degree")) : "";

            StringBuilder sb = new StringBuilder();
            if (!role.isEmpty() || !degree.isEmpty() || !skills.isEmpty()) {
                sb.append("Motivated ").append(!role.isEmpty() ? role : "Professional");
                if (!degree.isEmpty()) {
                    sb.append(" with academic background in ").append(degree);
                }
                if (!skills.isEmpty()) {
                    sb.append(" skilled in ").append(String.join(", ", skills.subList(0, Math.min(4, skills.size()))));
                }
                sb.append(".");
            }
            resumeData.put("summary", sb.toString());
        }

        String resolvedTemplate = normalizeTemplate(
                template != null && !template.isBlank() ? template : strVal(resumeData.get("template"))
        );
        resumeData.put("template", resolvedTemplate);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("resumeData", resumeData);
        return response;
    }

    @Override
    public byte[] generateDocx(Long id, UUID userId) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        Map<String, Object> data = deserializeJson(entity.getResumeDataJson(), Map.class);
        if (data == null) data = new HashMap<>();
        if (entity.getTemplate() != null && !entity.getTemplate().isBlank() && strVal(data.get("template")).isEmpty()) {
            data.put("template", entity.getTemplate());
        }
        return generateDocxFromData(data);
    }

    @Override
    public byte[] generateDocxFromData(Object rawData) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ZipOutputStream zos = new ZipOutputStream(baos);

            Map<String, Object> data = toMutableMap(rawData);
            String template = normalizeTemplate(strVal(data.get("template")));
            boolean centered = "classic".equals(template) || "fresher".equals(template);
            String primaryHex = switch (template) {
                case "classic" -> "1E293B";
                case "developer" -> "0369A1";
                case "fresher" -> "047857";
                default -> "0F172A";
            };
            String accentHex = switch (template) {
                case "classic" -> "475569";
                case "developer" -> "0284C7";
                case "fresher" -> "059669";
                default -> "2563EB";
            };
            String jc = centered ? "center" : "left";

            Map<String, Object> pd = toMutableMap(data.get("personal_details"));
            String name = strVal(pd.get("name"));
            String jobTitle = strVal(pd.get("job_title"));
            String email = strVal(pd.get("email"));
            String phone = strVal(pd.get("phone"));
            String location = strVal(pd.get("location"));
            String website = strVal(pd.get("website"));
            String linkedin = strVal(pd.get("linkedin"));
            String github = strVal(pd.get("github"));
            String summary = strVal(data.get("summary"));

            StringBuilder body = new StringBuilder();
            if (!name.isEmpty()) {
                body.append(docxPara(name.toUpperCase(), 36, true, primaryHex, jc, 60));
            }
            if (!jobTitle.isEmpty()) {
                body.append(docxPara(jobTitle, 22, true, accentHex, jc, 60));
            }
            List<String> contacts = new ArrayList<>();
            for (String c : List.of(email, phone, location, website, linkedin, github)) {
                if (!c.isEmpty()) contacts.add(c);
            }
            if (!contacts.isEmpty()) {
                body.append(docxPara(String.join(" | ", contacts), 18, false, "334155", jc, 140));
            }

            if (!summary.isEmpty()) {
                body.append(docxSectionHeader("PROFESSIONAL SUMMARY", accentHex));
                body.append(docxPara(summary, 20, false, "334155", "left", 100));
            }

            List<Map<String, Object>> experience = asMapList(data.get("experience"));
            if (!experience.isEmpty()) {
                body.append(docxSectionHeader("WORK EXPERIENCE", accentHex));
                for (Map<String, Object> exp : experience) {
                    String header = joinNonEmpty(" — ", strVal(exp.get("role")), strVal(exp.get("company")));
                    String dur = strVal(exp.get("duration"));
                    if (!dur.isEmpty()) header += " (" + dur + ")";
                    String loc = strVal(exp.get("location"));
                    if (!loc.isEmpty()) header += " | " + loc;
                    if (!header.isEmpty()) body.append(docxPara(header, 20, true, "0F172A", "left", 30));
                    String desc = strVal(exp.get("description"));
                    if (!desc.isEmpty()) {
                        for (String line : desc.split("\\r?\\n")) {
                            if (!line.trim().isEmpty()) {
                                body.append(docxPara("• " + line.trim().replaceFirst("^[•\\-]\\s*", ""), 19, false, "334155", "left", 20));
                            }
                        }
                    }
                    String ach = strVal(exp.get("achievements"));
                    if (!ach.isEmpty()) {
                        body.append(docxPara("Key Achievement: " + ach, 19, false, "334155", "left", 60));
                    }
                }
            }

            List<Map<String, Object>> education = asMapList(data.get("education"));
            if (!education.isEmpty()) {
                body.append(docxSectionHeader("EDUCATION", accentHex));
                for (Map<String, Object> edu : education) {
                    String line = joinNonEmpty(" — ", strVal(edu.get("degree")), strVal(edu.get("institution")));
                    String year = strVal(edu.get("year"));
                    if (!year.isEmpty()) line += " (" + year + ")";
                    String grade = strVal(edu.get("grade"));
                    if (!grade.isEmpty()) line += " | Grade: " + grade;
                    if (!line.isEmpty()) body.append(docxPara(line, 20, false, "334155", "left", 40));
                }
            }

            List<Map<String, Object>> projects = asMapList(data.get("projects"));
            if (!projects.isEmpty()) {
                body.append(docxSectionHeader("KEY PROJECTS", accentHex));
                for (Map<String, Object> proj : projects) {
                    String line = strVal(proj.get("title"));
                    String tech = strVal(proj.get("tech"));
                    if (!tech.isEmpty()) line += " | Tech: " + tech;
                    String link = strVal(proj.get("link"));
                    if (!link.isEmpty()) line += " (" + link + ")";
                    if (!line.isEmpty()) body.append(docxPara(line, 20, true, "0F172A", "left", 20));
                    String desc = strVal(proj.get("description"));
                    if (!desc.isEmpty()) body.append(docxPara("• " + desc, 19, false, "334155", "left", 40));
                }
            }

            List<String> skills = asStringList(data.get("skills"));
            if (!skills.isEmpty()) {
                body.append(docxSectionHeader("SKILLS & EXPERTISE", accentHex));
                body.append(docxPara(String.join(" • ", skills), 20, false, "334155", "left", 80));
            }

            List<Map<String, Object>> certifications = asMapList(data.get("certifications"));
            if (!certifications.isEmpty()) {
                body.append(docxSectionHeader("CERTIFICATIONS", accentHex));
                for (Map<String, Object> cert : certifications) {
                    String line = joinNonEmpty(" — ", strVal(cert.get("name")), strVal(cert.get("issuer")));
                    String year = strVal(cert.get("year"));
                    if (!year.isEmpty()) line += " (" + year + ")";
                    if (!line.isEmpty()) body.append(docxPara("• " + line, 19, false, "334155", "left", 30));
                }
            }

            List<Map<String, Object>> achievements = asMapList(data.get("achievements"));
            if (!achievements.isEmpty()) {
                body.append(docxSectionHeader("HONORS & ACHIEVEMENTS", accentHex));
                for (Map<String, Object> ach : achievements) {
                    String t = strVal(ach.get("title"));
                    String d = strVal(ach.get("description"));
                    String yr = strVal(ach.get("year"));
                    String line = t + (!yr.isEmpty() ? " (" + yr + ")" : "") + (!d.isEmpty() ? (t.isEmpty() ? d : ": " + d) : "");
                    if (!line.isEmpty()) body.append(docxPara("• " + line, 19, false, "334155", "left", 30));
                }
            }

            List<Map<String, Object>> languages = asMapList(data.get("languages"));
            if (!languages.isEmpty()) {
                List<String> langParts = new ArrayList<>();
                for (Map<String, Object> l : languages) {
                    String lang = strVal(l.get("language"));
                    String prof = strVal(l.get("proficiency"));
                    if (!lang.isEmpty()) langParts.add(prof.isEmpty() ? lang : lang + " (" + prof + ")");
                }
                if (!langParts.isEmpty()) {
                    body.append(docxSectionHeader("LANGUAGES", accentHex));
                    body.append(docxPara(String.join(", ", langParts), 20, false, "334155", "left", 60));
                }
            }

            zos.putNextEntry(new ZipEntry("[Content_Types].xml"));
            zos.write("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/></Types>".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("_rels/.rels"));
            zos.write("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/></Relationships>".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("word/document.xml"));
            String docXml = "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                    + "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">"
                    + "<w:body>" + body + "<w:sectPr/></w:body></w:document>";
            zos.write(docXml.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.close();
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate DOCX file", e);
            throw new IllegalStateException("Failed to generate DOCX document.", e);
        }
    }

    // ── Fixed NLP Parsing Helper (Java fallback) ───────────────────────────────

    private Map<String, Object> parseTextToStructuredResume(String text, String targetRole) {
        Map<String, Object> pd = new HashMap<>();

        String name = extractNameSafely(text);
        pd.put("name", name);

        Matcher emailMatcher = Pattern.compile("[\\w\\.-]+@[\\w\\.-]+\\.\\w+").matcher(text);
        pd.put("email", emailMatcher.find() ? emailMatcher.group(0) : "");

        Matcher phoneMatcher = Pattern.compile("(?:\\+?\\d{1,3}[-.\\s]?)?\\(?\\d{3,5}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}").matcher(text);
        pd.put("phone", phoneMatcher.find() ? phoneMatcher.group(0).trim() : "");
        pd.put("location", extractLocation(text));

        String role = targetRole != null && !targetRole.isBlank() ? targetRole.trim() : "";
        pd.put("job_title", role);
        pd.put("website", "");
        pd.put("linkedin", extractPattern(text, "(?i)(?:https?://)?(?:www\\.)?linkedin\\.com/in/[\\w-]+"));
        pd.put("github", extractPattern(text, "(?i)(?:https?://)?(?:www\\.)?github\\.com/[\\w-]+"));

        // Extract Education with strict word boundaries
        List<Map<String, Object>> education = new ArrayList<>();
        String degree = "";
        if (containsRegex(text, "\\b(?:b\\.?tech(?:nology)?|bachelor of technology)\\b")) {
            degree = "B.Tech";
        } else if (containsRegex(text, "\\b(?:b\\.?e\\.?|bachelor of engineering)\\b")) {
            degree = "B.E.";
        } else if (containsRegex(text, "\\b(?:m\\.?tech(?:nology)?|master of technology)\\b")) {
            degree = "M.Tech";
        } else if (containsRegex(text, "\\b(?:m\\.?e\\.?|master of engineering)\\b")) {
            degree = "M.E.";
        } else if (containsRegex(text, "\\b(?:b\\.?sc|b\\.s\\.|bachelor of science)\\b")) {
            degree = "B.Sc";
        } else if (containsRegex(text, "\\b(?:m\\.?sc|m\\.s\\.|master of science)\\b")) {
            degree = "M.Sc";
        } else if (containsRegex(text, "\\b(?:bca|bachelor of computer applications)\\b")) {
            degree = "BCA";
        } else if (containsRegex(text, "\\b(?:mca|master of computer applications)\\b")) {
            degree = "MCA";
        } else if (containsRegex(text, "\\b(?:mba|master of business administration)\\b")) {
            degree = "MBA";
        }

        String fieldOfStudy = "";
        if (containsRegex(text, "\\b(?:artificial intelligence and machine learning|ai\\s*(?:&|and)\\s*ml|ai/ml)\\b")) {
            fieldOfStudy = "Artificial Intelligence & Machine Learning";
        } else if (containsRegex(text, "\\b(?:computer science and engineering|computer science|cse)\\b")) {
            fieldOfStudy = "Computer Science";
        } else if (containsRegex(text, "\\b(?:data science|data analytics)\\b")) {
            fieldOfStudy = "Data Science";
        } else if (containsRegex(text, "\\binformation technology\\b")) {
            fieldOfStudy = "Information Technology";
        }

        String year = extractPattern(text, "\\b(20[12]\\d)\\b");

        if (!degree.isEmpty() || !fieldOfStudy.isEmpty()) {
            String degLabel = (!degree.isEmpty() && !fieldOfStudy.isEmpty())
                    ? degree + " in " + fieldOfStudy
                    : (!degree.isEmpty() ? degree : fieldOfStudy);
            Map<String, Object> eduEntry = new HashMap<>();
            eduEntry.put("degree", degLabel);
            eduEntry.put("institution", "");
            eduEntry.put("year", year);
            eduEntry.put("grade", "");
            eduEntry.put("location", "");
            eduEntry.put("description", "");
            education.add(eduEntry);
        }

        // Extract Skills using strict word boundaries (avoids matching "C" inside "Computer Science")
        List<String> foundSkills = new ArrayList<>();
        for (String skill : KNOWN_SKILLS) {
            if (containsWord(text, skill)) {
                foundSkills.add(skill);
            }
        }

        // Extract Projects
        List<Map<String, Object>> projects = new ArrayList<>();
        Pattern projPattern = Pattern.compile("(?i)\\b(?:developed|built|created|engineered|designed|worked on)\\s+(?:an?|the)?\\s*([a-zA-Z0-9\\s\\-]{4,45}?)(?:\\s+(?:using|with|in)\\s+([a-zA-Z0-9\\s,\\+]+?))?(?:\\.|\\sand\\scompleted|,|$)");
        Matcher projMatcher = projPattern.matcher(text);
        while (projMatcher.find()) {
            String pTitle = projMatcher.group(1).trim();
            String tech = projMatcher.group(2) != null ? projMatcher.group(2).trim() : "";
            if (pTitle.length() > 3 && !pTitle.toLowerCase().contains("internship") && !pTitle.toLowerCase().contains("degree")) {
                Map<String, Object> proj = new HashMap<>();
                proj.put("title", capitalizeWords(pTitle));
                proj.put("tech", capitalizeWords(tech));
                proj.put("description", "Developed " + pTitle + "." + (!tech.isEmpty() ? " Implemented using " + tech + "." : ""));
                proj.put("link", "");
                projects.add(proj);
            }
        }

        // Generate concise factual summary ONLY from extracted facts
        String summary = "";
        if (!name.isEmpty() || !foundSkills.isEmpty() || !education.isEmpty()) {
            StringBuilder sb = new StringBuilder("Motivated ");
            sb.append(!role.isEmpty() ? role : "Professional");
            if (!education.isEmpty()) {
                sb.append(" with academic background in ").append(education.get(0).get("degree"));
            }
            if (!foundSkills.isEmpty()) {
                sb.append(" skilled in ").append(String.join(", ", foundSkills.subList(0, Math.min(4, foundSkills.size()))));
            }
            sb.append(".");
            summary = sb.toString();
        }

        List<String> missingFields = new ArrayList<>();
        List<String> questions = new ArrayList<>();
        if (name.isEmpty()) {
            missingFields.add("Full Name");
            questions.add("What is your full name?");
        }
        if (strVal(pd.get("email")).isEmpty()) {
            missingFields.add("Email Address");
            questions.add("What is your contact email address?");
        }
        if (strVal(pd.get("phone")).isEmpty()) {
            missingFields.add("Phone Number");
            questions.add("What phone number should recruiters use to contact you?");
        }
        if (education.isEmpty()) {
            missingFields.add("Education Qualification");
            questions.add("What is your highest degree, college/university name, and graduation year?");
        }
        if (foundSkills.isEmpty()) {
            missingFields.add("Technical Skills");
            questions.add("What specific programming languages, frameworks, or tools do you know?");
        }

        Map<String, Object> result = new HashMap<>();
        result.put("personal_details", pd);
        result.put("summary", summary);
        result.put("education", education);
        result.put("experience", Collections.emptyList());
        result.put("projects", projects);
        result.put("skills", foundSkills);
        result.put("certifications", Collections.emptyList());
        result.put("achievements", Collections.emptyList());
        result.put("languages", Collections.emptyList()); // Never fabricate unstated language
        result.put("template", "modern_ats");
        result.put("missing_fields", missingFields);
        result.put("clarification_questions", questions);
        return result;
    }

    private String extractNameSafely(String text) {
        // Pattern 1: Explicit intro with REQUIRED trailing horizontal whitespace
        Pattern intro = Pattern.compile(
                "(?i)\\b(?:my[ \\t]+name[ \\t]+is|this[ \\t]+is|i[ \\t]+am|i'm|myself)[ \\t]+([A-Za-z][A-Za-z'\\-]*(?:[ \\t]+[A-Za-z][A-Za-z'\\-]*){0,3})"
        );
        Matcher m1 = intro.matcher(text);
        while (m1.find()) {
            String cleaned = cleanNameCandidate(m1.group(1));
            if (!cleaned.isEmpty()) return cleaned;
        }

        // Pattern 2: Strict "Name:" label on single line (never matches "surname", "username", or across newlines)
        Pattern label = Pattern.compile(
                "(?i)(?:^|\\n)[ \\t]*(?:full[ \\t]+)?name[ \\t]*[:\\-][ \\t]*([A-Za-z][A-Za-z'\\-]*(?:[ \\t]+[A-Za-z][A-Za-z'\\-]*){0,3})"
        );
        Matcher m2 = label.matcher(text);
        while (m2.find()) {
            String cleaned = cleanNameCandidate(m2.group(1));
            if (!cleaned.isEmpty()) return cleaned;
        }

        // Pattern 3: First line if 2-4 clean alphabetic capitalized words
        String[] lines = text.trim().split("\\r?\\n");
        if (lines.length > 0) {
            String first = lines[0].trim();
            String[] words = first.split("\\s+");
            if (words.length >= 2 && words.length <= 4) {
                boolean allCap = true;
                for (String w : words) {
                    if (!w.isEmpty() && Character.isLetter(w.charAt(0)) && !Character.isUpperCase(w.charAt(0))) {
                        allCap = false;
                        break;
                    }
                }
                if (allCap) {
                    String cleaned = cleanNameCandidate(first);
                    if (!cleaned.isEmpty() && cleaned.split("\\s+").length >= 2) {
                        return cleaned;
                    }
                }
            }
        }
        return "";
    }

    private String cleanNameCandidate(String raw) {
        if (raw == null || raw.isBlank()) return "";
        String candidate = raw.split("\\r?\\n")[0].trim();
        candidate = candidate.split("[.!?,;:]|(?i)\\s+\\b(?:and|from|with|who|at|in|email|phone|mobile|currently|studying|working|looking|completed|skilled|pursuing|i)\\b")[0]
                .replaceAll("^[\\s.,;:!?\\-–—]+|[\\s.,;:!?\\-–—]+$", "");
        if (candidate.isEmpty()) return "";
        String[] words = candidate.split("\\s+");
        if (words.length < 1 || words.length > 4) return "";
        for (String w : words) {
            if (!w.matches("^[A-Za-z][A-Za-z'\\-]*$")) return "";
            if (NON_NAME_WORDS.contains(w.toLowerCase())) return "";
        }
        return candidate;
    }

    private String extractLocation(String text) {
        List<String> cities = List.of(
                "Bangalore", "Bengaluru", "Chennai", "Hyderabad", "Mumbai", "Pune", "Delhi",
                "Noida", "Gurgaon", "Gurugram", "Kolkata", "Coimbatore", "Kochi", "Trivandrum",
                "San Francisco", "New York", "London", "Singapore", "Berlin", "Toronto"
        );
        for (String city : cities) {
            if (containsWord(text, city)) return city;
        }
        return "";
    }

    private Map<String, Object> computeAtsAudit(Map<String, Object> resumeData) {
        int score = 0;
        List<String> strengths = new ArrayList<>();
        List<String> improvements = new ArrayList<>();
        List<String> missingKeywords = new ArrayList<>();

        Map<String, Object> pd = toMutableMap(resumeData.get("personal_details"));
        int filledPi = 0;
        for (String k : List.of("name", "email", "phone", "location")) {
            if (!strVal(pd.get(k)).isEmpty()) filledPi++;
        }
        score += filledPi * 5;
        if (filledPi == 4) {
            strengths.add("Complete contact details provided (Name, Email, Phone, Location).");
        } else {
            improvements.add("Complete all core contact details (Name, Email, Phone, Location).");
        }

        String summary = strVal(resumeData.get("summary"));
        if (summary.length() >= 30) {
            score += 10;
            strengths.add("Strong professional summary defined.");
        } else {
            improvements.add("Add a concise 2-3 sentence professional summary.");
        }

        List<Map<String, Object>> exp = asMapList(resumeData.get("experience"));
        if (!exp.isEmpty()) {
            score += 25;
            strengths.add("Work experience section contains " + exp.size() + " entry/entries.");
        } else {
            improvements.add("Add work experience or internships with bullet points.");
        }

        List<Map<String, Object>> edu = asMapList(resumeData.get("education"));
        if (!edu.isEmpty()) {
            score += 15;
            strengths.add("Education details included.");
        } else {
            improvements.add("Add formal education or degree qualifications.");
        }

        List<String> skills = asStringList(resumeData.get("skills"));
        if (skills.size() >= 5) {
            score += 15;
            strengths.add("Good range of skills listed (" + skills.size() + " skills).");
        } else if (!skills.isEmpty()) {
            score += skills.size() * 3;
            improvements.add("Expand skills list to at least 5 relevant technical and soft skills.");
        } else {
            improvements.add("Include technical and domain-specific skills.");
        }

        List<Map<String, Object>> proj = asMapList(resumeData.get("projects"));
        List<Map<String, Object>> certs = asMapList(resumeData.get("certifications"));
        if (!proj.isEmpty()) {
            score += 10;
            strengths.add("Projects section showcases hands-on work.");
        }
        if (!certs.isEmpty()) {
            score += 5;
            strengths.add("Certifications add credibility.");
        }
        if (proj.isEmpty() && certs.isEmpty()) {
            improvements.add("Add projects or certifications to stand out.");
        }

        Set<String> userSkillsLower = new HashSet<>();
        for (String s : skills) userSkillsLower.add(s.toLowerCase());
        for (String kw : List.of("Git", "REST API", "SQL", "Agile", "Problem Solving", "CI/CD", "Docker")) {
            if (!userSkillsLower.contains(kw.toLowerCase())) {
                missingKeywords.add(kw);
            }
        }

        String grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 50 ? "C" : "D";

        Map<String, Object> result = new HashMap<>();
        result.put("score", Math.min(score, 100));
        result.put("grade", grade);
        result.put("strengths", strengths);
        result.put("improvements", improvements);
        result.put("weaknesses", improvements);
        result.put("missing_keywords", missingKeywords.size() > 5 ? missingKeywords.subList(0, 5) : missingKeywords);
        result.put("formatting_issues", Collections.emptyList());
        result.put("suggestions", improvements.size() > 6 ? improvements.subList(0, 6) : improvements);
        return result;
    }

    // ── Pure-Java Multi-Template PDF Fallback Builder ──────────────────────────

    private byte[] buildPureJavaPdf(Map<String, Object> data, String template) {
        List<String> lines = new ArrayList<>();
        Map<String, Object> pd = toMutableMap(data.get("personal_details"));
        String name = strVal(pd.get("name"));
        if (!name.isEmpty()) lines.add("BOLD:" + name.toUpperCase());
        String title = strVal(pd.get("job_title"));
        if (!title.isEmpty()) lines.add("ACCENT:" + title);

        List<String> contacts = new ArrayList<>();
        for (String c : List.of(strVal(pd.get("email")), strVal(pd.get("phone")), strVal(pd.get("location")),
                strVal(pd.get("website")), strVal(pd.get("linkedin")), strVal(pd.get("github")))) {
            if (!c.isEmpty()) contacts.add(c);
        }
        if (!contacts.isEmpty()) lines.add(String.join(" | ", contacts));
        lines.add("HR:");

        String summary = strVal(data.get("summary"));
        if (!summary.isEmpty()) {
            lines.add("HEADER:PROFESSIONAL SUMMARY");
            wrapLine(summary, 90, lines);
        }

        List<Map<String, Object>> expList = asMapList(data.get("experience"));
        if (!expList.isEmpty()) {
            lines.add("HEADER:WORK EXPERIENCE");
            for (Map<String, Object> exp : expList) {
                String h = joinNonEmpty(" - ", strVal(exp.get("role")), strVal(exp.get("company")));
                if (!strVal(exp.get("duration")).isEmpty()) h += " (" + strVal(exp.get("duration")) + ")";
                if (!h.isEmpty()) lines.add("BOLD_SM:" + h);
                if (!strVal(exp.get("description")).isEmpty()) wrapLine("- " + strVal(exp.get("description")), 88, lines);
            }
        }

        List<Map<String, Object>> eduList = asMapList(data.get("education"));
        if (!eduList.isEmpty()) {
            lines.add("HEADER:EDUCATION");
            for (Map<String, Object> edu : eduList) {
                String h = joinNonEmpty(" - ", strVal(edu.get("degree")), strVal(edu.get("institution")));
                if (!strVal(edu.get("year")).isEmpty()) h += " (" + strVal(edu.get("year")) + ")";
                if (!strVal(edu.get("grade")).isEmpty()) h += " | Grade: " + strVal(edu.get("grade"));
                if (!h.isEmpty()) wrapLine(h, 90, lines);
            }
        }

        List<Map<String, Object>> projList = asMapList(data.get("projects"));
        if (!projList.isEmpty()) {
            lines.add("HEADER:KEY PROJECTS");
            for (Map<String, Object> proj : projList) {
                String h = strVal(proj.get("title"));
                if (!strVal(proj.get("tech")).isEmpty()) h += " | Tech: " + strVal(proj.get("tech"));
                if (!h.isEmpty()) lines.add("BOLD_SM:" + h);
                if (!strVal(proj.get("description")).isEmpty()) wrapLine("- " + strVal(proj.get("description")), 88, lines);
            }
        }

        List<String> skills = asStringList(data.get("skills"));
        if (!skills.isEmpty()) {
            lines.add("HEADER:SKILLS & EXPERTISE");
            wrapLine(String.join(" | ", skills), 90, lines);
        }

        List<Map<String, Object>> certs = asMapList(data.get("certifications"));
        if (!certs.isEmpty()) {
            lines.add("HEADER:CERTIFICATIONS");
            for (Map<String, Object> c : certs) {
                String h = joinNonEmpty(" - ", strVal(c.get("name")), strVal(c.get("issuer")));
                if (!strVal(c.get("year")).isEmpty()) h += " (" + strVal(c.get("year")) + ")";
                if (!h.isEmpty()) wrapLine("- " + h, 88, lines);
            }
        }

        List<Map<String, Object>> achievements = asMapList(data.get("achievements"));
        if (!achievements.isEmpty()) {
            lines.add("HEADER:HONORS & ACHIEVEMENTS");
            for (Map<String, Object> ach : achievements) {
                String t = strVal(ach.get("title"));
                String d = strVal(ach.get("description"));
                String yr = strVal(ach.get("year"));
                String h = t + (!yr.isEmpty() ? " (" + yr + ")" : "") + (!d.isEmpty() ? (t.isEmpty() ? d : ": " + d) : "");
                if (!h.isEmpty()) wrapLine("- " + h, 88, lines);
            }
        }

        List<Map<String, Object>> langs = asMapList(data.get("languages"));
        if (!langs.isEmpty()) {
            List<String> lp = new ArrayList<>();
            for (Map<String, Object> l : langs) {
                String ln = strVal(l.get("language"));
                String pr = strVal(l.get("proficiency"));
                if (!ln.isEmpty()) lp.add(pr.isEmpty() ? ln : ln + " (" + pr + ")");
            }
            if (!lp.isEmpty()) {
                lines.add("HEADER:LANGUAGES");
                wrapLine(String.join(", ", lp), 90, lines);
            }
        }

        String rgbAccent = switch (template) {
            case "classic" -> "0.28 0.33 0.41";
            case "developer" -> "0.01 0.52 0.78";
            case "fresher" -> "0.02 0.59 0.41";
            default -> "0.15 0.39 0.92";
        };

        StringBuilder stream = new StringBuilder();
        double y = 800;
        for (String line : lines) {
            if (y < 45) break;
            if (line.equals("HR:")) {
                stream.append(rgbAccent).append(" RG 1.5 w 45 ").append(y).append(" m 550 ").append(y).append(" l S\n");
                y -= 18;
            } else if (line.startsWith("BOLD:")) {
                stream.append("BT /F2 18 Tf 0.06 0.09 0.16 rg 45 ").append(y).append(" Td (")
                      .append(pdfEscape(line.substring(5))).append(") Tj ET\n");
                y -= 20;
            } else if (line.startsWith("ACCENT:")) {
                stream.append("BT /F2 11 Tf ").append(rgbAccent).append(" rg 45 ").append(y).append(" Td (")
                      .append(pdfEscape(line.substring(7))).append(") Tj ET\n");
                y -= 16;
            } else if (line.startsWith("HEADER:")) {
                y -= 6;
                stream.append("BT /F2 11 Tf ").append(rgbAccent).append(" rg 45 ").append(y).append(" Td (")
                      .append(pdfEscape(line.substring(7))).append(") Tj ET\n");
                y -= 14;
            } else if (line.startsWith("BOLD_SM:")) {
                stream.append("BT /F2 10 Tf 0.1 0.1 0.1 rg 45 ").append(y).append(" Td (")
                      .append(pdfEscape(line.substring(8))).append(") Tj ET\n");
                y -= 13;
            } else {
                stream.append("BT /F1 9.5 Tf 0.2 0.25 0.33 rg 45 ").append(y).append(" Td (")
                      .append(pdfEscape(line)).append(") Tj ET\n");
                y -= 13;
            }
        }

        byte[] contentBytes = stream.toString().getBytes(StandardCharsets.ISO_8859_1);
        ByteArrayOutputStream pdf = new ByteArrayOutputStream();
        List<Integer> offsets = new ArrayList<>();

        writeAscii(pdf, "%PDF-1.4\n");
        offsets.add(pdf.size());
        writeAscii(pdf, "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n");
        offsets.add(pdf.size());
        writeAscii(pdf, "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n");
        offsets.add(pdf.size());
        writeAscii(pdf, "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj\n");
        offsets.add(pdf.size());
        writeAscii(pdf, "4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n");
        offsets.add(pdf.size());
        writeAscii(pdf, "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n");
        offsets.add(pdf.size());
        writeAscii(pdf, "6 0 obj << /Length " + contentBytes.length + " >> stream\n");
        pdf.writeBytes(contentBytes);
        writeAscii(pdf, "\nendstream endobj\n");

        int xrefOffset = pdf.size();
        writeAscii(pdf, "xref\n0 " + (offsets.size() + 1) + "\n0000000000 65535 f \n");
        for (int off : offsets) {
            writeAscii(pdf, String.format("%010d 00000 n \n", off));
        }
        writeAscii(pdf, "trailer << /Size " + (offsets.size() + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF");
        return pdf.toByteArray();
    }

    private void wrapLine(String text, int maxLen, List<String> out) {
        String clean = text.replaceAll("\\s+", " ").trim();
        while (clean.length() > maxLen) {
            int idx = clean.lastIndexOf(' ', maxLen);
            if (idx <= 0) idx = maxLen;
            out.add(clean.substring(0, idx));
            clean = clean.substring(idx).trim();
        }
        if (!clean.isEmpty()) out.add(clean);
    }

    private String pdfEscape(String s) {
        return s.replaceAll("[^\\x20-\\x7E]", " ")
                .replace("\\", "\\\\")
                .replace("(", "\\(")
                .replace(")", "\\)");
    }

    private void writeAscii(ByteArrayOutputStream out, String s) {
        out.writeBytes(s.getBytes(StandardCharsets.ISO_8859_1));
    }

    // ── Utility Helpers ────────────────────────────────────────────────────────

    private String cleanBaseUrl() {
        return (pythonAiBaseUrl != null ? pythonAiBaseUrl : "http://localhost:8000").replaceAll("/+$", "");
    }

    private String normalizeTemplate(String template) {
        if (template == null) return "modern_ats";
        String t = template.trim().toLowerCase();
        return ALLOWED_TEMPLATES.contains(t) ? t : "modern_ats";
    }

    private boolean containsWord(String text, String word) {
        if (text == null || text.isEmpty() || word == null || word.isEmpty()) return false;
        String escaped = Pattern.quote(word);
        return Pattern.compile("(?i)(?<![A-Za-z0-9])" + escaped + "(?![A-Za-z0-9])").matcher(text).find();
    }

    private boolean containsRegex(String text, String regex) {
        return Pattern.compile("(?i)" + regex).matcher(text).find();
    }

    private String extractPattern(String text, String regex) {
        Matcher m = Pattern.compile(regex).matcher(text);
        return m.find() ? m.group(0) : "";
    }

    private String docxSectionHeader(String title, String hexColor) {
        return "<w:p><w:pPr><w:spacing w:before=\"160\" w:after=\"60\"/><w:pBdr><w:bottom w:val=\"single\" w:sz=\"6\" w:space=\"2\" w:color=\""
                + hexColor + "\"/></w:pBdr></w:pPr><w:r><w:rPr><w:b/><w:sz w:val=\"22\"/><w:color w:val=\""
                + hexColor + "\"/></w:rPr><w:t>" + escapeXml(title) + "</w:t></w:r></w:p>";
    }

    private String docxPara(String text, int halfPts, boolean bold, String hexColor, String jc, int spaceAfter) {
        return "<w:p><w:pPr><w:jc w:val=\"" + jc + "\"/><w:spacing w:after=\"" + spaceAfter + "\"/></w:pPr>"
                + "<w:r><w:rPr>" + (bold ? "<w:b/>" : "") + "<w:sz w:val=\"" + halfPts + "\"/><w:color w:val=\""
                + hexColor + "\"/></w:rPr><w:t xml:space=\"preserve\">" + escapeXml(text) + "</w:t></w:r></w:p>";
    }

    private String joinNonEmpty(String sep, String a, String b) {
        if (a.isEmpty()) return b;
        if (b.isEmpty()) return a;
        return a + sep + b;
    }

    private String strVal(Object v) {
        return v == null ? "" : String.valueOf(v).trim();
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> toMutableMap(Object obj) {
        if (obj == null) return new HashMap<>();
        if (obj instanceof Map<?, ?> m) {
            Map<String, Object> copy = new HashMap<>();
            m.forEach((k, v) -> copy.put(String.valueOf(k), v));
            return copy;
        }
        Map<String, Object> deserialized = deserializeJson(serializeJson(obj), Map.class);
        return deserialized != null ? new HashMap<>(deserialized) : new HashMap<>();
    }

    private List<String> asStringList(Object obj) {
        if (!(obj instanceof List<?> list)) return Collections.emptyList();
        List<String> out = new ArrayList<>();
        for (Object item : list) {
            if (item != null) {
                String s = String.valueOf(item).trim();
                if (!s.isEmpty()) out.add(s);
            }
        }
        return out;
    }

    private List<Map<String, Object>> asMapList(Object obj) {
        if (!(obj instanceof List<?> list)) return Collections.emptyList();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object item : list) {
            if (item instanceof Map<?, ?>) out.add(toMutableMap(item));
        }
        return out;
    }

    private ResumeDto mapToDto(ResumeEntity entity) {
        Map<String, Object> data = deserializeJson(entity.getResumeDataJson(), Map.class);
        List<String> suggestions = deserializeJson(entity.getSuggestionsJson(), List.class);

        return ResumeDto.builder()
                .id(entity.getId())
                .title(entity.getTitle())
                .template(entity.getTemplate())
                .resumeData(data != null ? data : new HashMap<>())
                .resumeFile(entity.getResumeFile())
                .score(entity.getScore() != null ? entity.getScore() : 0.0)
                .suggestions(suggestions != null ? suggestions : Collections.emptyList())
                .generatedAt(entity.getCreatedAt())
                .updatedAt(entity.getUpdatedAt())
                .build();
    }

    private String serializeJson(Object obj) {
        if (obj == null) return null;
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize JSON", e);
            return null;
        }
    }

    private <T> T deserializeJson(String json, Class<T> clazz) {
        if (json == null || json.isBlank()) return null;
        try {
            return objectMapper.readValue(json, clazz);
        } catch (JsonProcessingException e) {
            log.error("Failed to deserialize JSON", e);
            return null;
        }
    }

    private String escapeXml(String str) {
        if (str == null) return "";
        return str.replace("&", "&amp;")
                  .replace("<", "&lt;")
                  .replace(">", "&gt;")
                  .replace("\"", "&quot;")
                  .replace("'", "&apos;");
    }

    private String capitalizeWords(String input) {
        if (input == null || input.isBlank()) return "";
        String[] words = input.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (!w.isEmpty()) {
                if (sb.length() > 0) sb.append(" ");
                sb.append(Character.toUpperCase(w.charAt(0)))
                  .append(w.length() > 1 ? w.substring(1).toLowerCase() : "");
            }
        }
        return sb.toString();
    }
}
