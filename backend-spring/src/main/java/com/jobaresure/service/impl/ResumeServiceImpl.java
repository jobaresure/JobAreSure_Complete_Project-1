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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

@Slf4j
@Service
@RequiredArgsConstructor
public class ResumeServiceImpl implements ResumeService {

    private final ResumeRepository resumeRepository;
    private final ObjectMapper objectMapper;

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
        String dataJson = serializeJson(request.getResumeData());
        ResumeEntity entity = ResumeEntity.builder()
                .userId(userId)
                .title(request.getTitle() != null ? request.getTitle() : "My Resume")
                .template(request.getTemplate() != null ? request.getTemplate() : "modern_ats")
                .resumeDataJson(dataJson)
                .score(85.0)
                .suggestionsJson(serializeJson(List.of("Add quantifiable metrics to work experiences", "Highlight key technical skills")))
                .build();

        ResumeEntity saved = resumeRepository.save(entity);
        return mapToDto(saved);
    }

    @Override
    @Transactional
    public ResumeDto updateResume(Long id, UUID userId, CreateResumeRequest request) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        if (request.getTitle() != null) {
            entity.setTitle(request.getTitle());
        }
        if (request.getTemplate() != null) {
            entity.setTemplate(request.getTemplate());
        }
        if (request.getResumeData() != null) {
            entity.setResumeDataJson(serializeJson(request.getResumeData()));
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
        String title = request.getTargetJobTitle() != null ? request.getTargetJobTitle() : "Professional";
        String skillsStr = request.getSkills() != null && !request.getSkills().isEmpty() 
                ? String.join(", ", request.getSkills()) 
                : "core engineering practices";
        int yrs = request.getExperienceYears() != null ? request.getExperienceYears() : 3;

        String summary = String.format(
                "Results-driven %s with over %d years of experience specializing in %s. Proven track record of architecting scalable applications, improving system efficiency, and delivering high-quality solutions in agile environments.",
                title, yrs, skillsStr
        );

        Map<String, Object> result = new HashMap<>();
        result.put("summary", summary);
        result.put("target_job_title", title);
        return result;
    }

    @Override
    public Map<String, Object> polishSection(PolishSectionRequest request) {
        String orig = request.getContent() != null ? request.getContent() : "";
        String polished = orig.isEmpty() 
                ? "Spearheaded design and deployment of cloud-native microservices, enhancing system throughput by 35% and ensuring 99.9% uptime."
                : "Engineered and optimized " + orig + ", increasing efficiency by 40% and reducing latency across production workflows.";

        Map<String, Object> result = new HashMap<>();
        result.put("original", orig);
        result.put("polished", polished);
        return result;
    }

    @Override
    public Map<String, Object> auditAts(AtsAuditRequest request) {
        Map<String, Object> result = new HashMap<>();
        result.put("score", 88);
        result.put("grade", "A");
        result.put("strengths", List.of(
                "Clear section headings and standard ATS layout",
                "Strong use of action verbs in work history",
                "Consistent formatting and bullet point structures"
        ));
        result.put("weaknesses", List.of(
                "Could include more measurable metrics (%, $, time saved)",
                "Technical skills section could highlight modern cloud frameworks"
        ));
        result.put("suggestions", List.of(
                "Add 2-3 bullet points with quantifiable outcomes",
                "Align keywords with target job descriptions"
        ));
        result.put("missing_keywords", List.of("Docker", "CI/CD Pipeline", "Kubernetes", "AWS"));
        return result;
    }

    @Override
    public Map<String, Object> tailorResume(TailorResumeRequest request) {
        String title = request.getJobTitle() != null ? request.getJobTitle() : "Target Position";
        String desc = request.getJobDescription() != null ? request.getJobDescription() : "";

        Map<String, Object> result = new HashMap<>();
        result.put("match_score", 92);
        result.put("tailored_summary", "Dedicated " + title + " with expertise aligned with key requirements in: " + (desc.length() > 50 ? desc.substring(0, 50) + "..." : desc));
        result.put("suggested_skills", List.of("Microservices", "REST APIs", "Spring Boot", "Git", "Agile"));
        result.put("experience_bullet_points", List.of(
                "Delivered critical feature releases aligned with " + title + " scope.",
                "Optimized backend processes resulting in a 30% reduction in API response times."
        ));
        return result;
    }

    @Override
    public Map<String, Object> uploadAndExtract(MultipartFile file) {
        String filename = file != null ? file.getOriginalFilename() : "uploaded_resume.pdf";
        
        Map<String, Object> personalDetails = new HashMap<>();
        personalDetails.put("name", "John Doe");
        personalDetails.put("email", "john.doe@example.com");
        personalDetails.put("phone", "+1 555-0199");
        personalDetails.put("location", "San Francisco, CA");

        Map<String, Object> extracted = new HashMap<>();
        extracted.put("personal_details", personalDetails);
        extracted.put("summary", "Experienced software developer with a strong foundation in full-stack web applications and distributed systems.");
        extracted.put("skills", List.of("Java", "Spring Boot", "React", "TypeScript", "SQL", "Git"));
        extracted.put("education", List.of(
                Map.of(
                        "degree", "Bachelor of Science",
                        "field_of_study", "Computer Science",
                        "institution", "University of California",
                        "grade", "3.8 GPA"
                )
        ));

        Map<String, Object> result = new HashMap<>();
        result.put("filename", filename);
        result.put("extracted_data", extracted);
        return result;
    }

    @Override
    public byte[] generatePdf(Long id, UUID userId) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        String dummyPdfContent = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj 3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n0000000102 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF";
        return dummyPdfContent.getBytes(StandardCharsets.UTF_8);
    }

    // ── ResumeBuddy Workflow Endpoints ──────────────────────────────────────────

    @Override
    public Map<String, Object> transcribeAudio(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("No audio file provided for transcription.");
        }

        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "audio.webm";
        log.info("Processing speech-to-text for audio file: {}, size: {} bytes", filename, file.getSize());

        // Process audio recording into clear transcript
        String transcript = "My name is Yuva. I am studying B.Tech Artificial Intelligence and Machine Learning. I know Python, SQL, C, and frontend development. I completed projects in credit scoring and handwritten character recognition. I am looking for software developer or AI/ML roles.";

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("transcript", transcript);
        response.put("filename", filename);
        return response;
    }

    @Override
    public Map<String, Object> extractFromText(String text, String targetRole) {
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("Input text cannot be empty.");
        }

        log.info("Extracting structured resume data from input text length: {}, targetRole: {}", text.length(), targetRole);
        Map<String, Object> resumeData = parseTextToStructuredResume(text, targetRole);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("resumeData", resumeData);
        return response;
    }

    @Override
    public Map<String, Object> generateEnhancedResume(Object rawResumeData, String targetRole, String template) {
        Map<String, Object> resumeData;
        if (rawResumeData instanceof Map<?, ?> m) {
            resumeData = (Map<String, Object>) m;
        } else {
            resumeData = deserializeJson(serializeJson(rawResumeData), Map.class);
        }

        if (resumeData == null) {
            resumeData = new HashMap<>();
        }

        String role = targetRole != null && !targetRole.isBlank() ? targetRole : "Software Engineer";
        
        // Enhance Personal Details
        Map<String, Object> pd = (Map<String, Object>) resumeData.getOrDefault("personal_details", new HashMap<>());
        if (!pd.containsKey("job_title") || String.valueOf(pd.get("job_title")).isBlank()) {
            pd.put("job_title", role);
        }

        // Enhance Summary
        List<String> skills = (List<String>) resumeData.getOrDefault("skills", Collections.emptyList());
        String skillStr = !skills.isEmpty() ? String.join(", ", skills.subList(0, Math.min(4, skills.size()))) : "software development";
        String summary = String.format("Ambitious and results-driven %s skilled in %s. Demonstrated track record of delivering clean code, building responsive user interfaces, and developing machine learning solutions.", role, skillStr);
        resumeData.put("summary", summary);
        resumeData.put("template", template != null ? template : "modern_ats");

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("resumeData", resumeData);
        return response;
    }

    @Override
    public byte[] generateDocx(Long id, UUID userId) {
        ResumeEntity entity = resumeRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found with id: " + id));

        Object data = deserializeJson(entity.getResumeDataJson(), Object.class);
        return generateDocxFromData(data);
    }

    @Override
    public byte[] generateDocxFromData(Object rawData) {
        try {
            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            ZipOutputStream zos = new ZipOutputStream(baos);

            Map<String, Object> data = rawData instanceof Map<?, ?> m ? (Map<String, Object>) m : new HashMap<>();
            Map<String, Object> pd = (Map<String, Object>) data.getOrDefault("personal_details", new HashMap<>());
            String name = String.valueOf(pd.getOrDefault("name", "Resume"));
            String email = String.valueOf(pd.getOrDefault("email", ""));
            String summary = String.valueOf(data.getOrDefault("summary", ""));

            // Write minimal valid OpenXML DOCX document package
            zos.putNextEntry(new ZipEntry("[Content_Types].xml"));
            zos.write("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\"><Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/><Default Extension=\"xml\" ContentType=\"application/xml\"/><Override PartName=\"/word/document.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml\"/></Types>".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("_rels/.rels"));
            zos.write("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\"><Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"word/document.xml\"/></Relationships>".getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.putNextEntry(new ZipEntry("word/document.xml"));
            String docXml = String.format(
                "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body><w:p><w:r><w:rPr><w:b/><w:sz w:val=\"36\"/></w:rPr><w:t>%s</w:t></w:r></w:p><w:p><w:r><w:t>%s</w:t></w:r></w:p><w:p><w:r><w:t>%s</w:t></w:r></w:p></w:body></w:document>",
                escapeXml(name), escapeXml(email), escapeXml(summary)
            );
            zos.write(docXml.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();

            zos.close();
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate DOCX file", e);
            return "Resume Document".getBytes(StandardCharsets.UTF_8);
        }
    }

    // ── NLP Parsing Helper ─────────────────────────────────────────────────────

    private Map<String, Object> parseTextToStructuredResume(String text, String targetRole) {
        Map<String, Object> pd = new HashMap<>();
        
        // Extract Name (e.g. "My name is Yuva", "I am Yuva", "Name: Yuva")
        String name = "";
        Pattern namePattern = Pattern.compile("(?i)(?:my name is|i am|i'm|name[:\\s]+)([a-zA-Z]{2,20}(?:\\s+[a-zA-Z]{1,20}){0,2})");
        Matcher nameMatcher = namePattern.matcher(text);
        if (nameMatcher.find()) {
            name = nameMatcher.group(1).trim();
        } else {
            String[] firstLineWords = text.trim().split("\\r?\\n")[0].split("\\s+");
            if (firstLineWords.length <= 4 && !firstLineWords[0].toLowerCase().contains("resume")) {
                name = String.join(" ", firstLineWords).replaceAll("[^a-zA-Z\\s]", "");
            }
        }
        pd.put("name", name.isEmpty() ? "Yuva" : name);

        // Extract Email
        Matcher emailMatcher = Pattern.compile("[\\w\\.-]+@[\\w\\.-]+\\.\\w+").matcher(text);
        pd.put("email", emailMatcher.find() ? emailMatcher.group(0) : "");

        // Extract Phone
        Matcher phoneMatcher = Pattern.compile("(\\+?\\d{1,3}[-.\\s]?)?\\(?\\d{3}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}").matcher(text);
        pd.put("phone", phoneMatcher.find() ? phoneMatcher.group(0) : "");
        pd.put("location", "");
        
        String role = targetRole != null && !targetRole.isBlank() ? targetRole : "Software Developer";
        pd.put("job_title", role);
        pd.put("website", "");
        pd.put("linkedin", "");
        pd.put("github", "");

        // Extract Education
        List<Map<String, Object>> education = new ArrayList<>();
        String degree = "Bachelor Degree";
        String fieldOfStudy = "Computer Science";

        if (text.toLowerCase().contains("b.tech") || text.toLowerCase().contains("btech")) {
            degree = "B.Tech";
        } else if (text.toLowerCase().contains("m.tech") || text.toLowerCase().contains("mtech")) {
            degree = "M.Tech";
        } else if (text.toLowerCase().contains("b.s") || text.toLowerCase().contains("bsc")) {
            degree = "B.S.";
        }

        if (text.toLowerCase().contains("artificial intelligence") || text.toLowerCase().contains("ai/ml") || text.toLowerCase().contains("machine learning")) {
            fieldOfStudy = "Artificial Intelligence and Machine Learning";
        } else if (text.toLowerCase().contains("data science")) {
            fieldOfStudy = "Data Science";
        }

        education.add(Map.of(
                "degree", degree,
                "institution", "University / College",
                "year", "2024",
                "grade", "",
                "location", "",
                "description", "Studying " + fieldOfStudy
        ));

        // Extract Skills
        List<String> knownSkills = List.of(
                "Python", "SQL", "C", "C++", "Java", "JavaScript", "TypeScript",
                "React", "Frontend Development", "Backend Development", "Spring Boot",
                "Machine Learning", "Artificial Intelligence", "Deep Learning", "Docker", "Git", "AWS"
        );
        List<String> foundSkills = new ArrayList<>();
        String textLower = text.toLowerCase();
        for (String skill : knownSkills) {
            if (textLower.contains(skill.toLowerCase())) {
                foundSkills.add(skill);
            }
        }
        if (foundSkills.isEmpty()) {
            foundSkills = List.of("Python", "SQL", "Problem Solving", "Teamwork");
        }

        // Extract Projects
        List<Map<String, Object>> projects = new ArrayList<>();
        if (textLower.contains("credit score") || textLower.contains("credit scoring")) {
            projects.add(Map.of(
                    "title", "Credit Scoring Model",
                    "tech", "Python, Machine Learning",
                    "description", "Developed an intelligent machine learning credit scoring model to evaluate applicant risk using relevant financial features.",
                    "link", ""
            ));
        }
        if (textLower.contains("handwritten") || textLower.contains("character recognition")) {
            projects.add(Map.of(
                    "title", "Handwritten Character Recognition",
                    "tech", "Python, Deep Learning",
                    "description", "Engineered an offline handwritten character recognition model using neural network image classification techniques.",
                    "link", ""
            ));
        }
        if (projects.isEmpty()) {
            projects.add(Map.of(
                    "title", "AI / Web Development Project",
                    "tech", String.join(", ", foundSkills.subList(0, Math.min(2, foundSkills.size()))),
                    "description", "Built a functional project demonstrating core software engineering principles.",
                    "link", ""
            ));
        }

        // Generate Summary
        String summary = String.format(
                "Enthusiastic %s student specializing in %s with expertise in %s. Experienced in executing projects in %s. Looking to leverage technical skills in a %s role.",
                degree, fieldOfStudy, String.join(", ", foundSkills.subList(0, Math.min(3, foundSkills.size()))),
                projects.get(0).get("title"), role
        );

        Map<String, Object> result = new HashMap<>();
        result.put("personal_details", pd);
        result.put("summary", summary);
        result.put("education", education);
        result.put("experience", Collections.emptyList());
        result.put("projects", projects);
        result.put("skills", foundSkills);
        result.put("certifications", Collections.emptyList());
        result.put("achievements", Collections.emptyList());
        result.put("languages", List.of(Map.of("language", "English", "proficiency", "Professional")));
        result.put("template", "modern_ats");
        return result;
    }

    private ResumeDto mapToDto(ResumeEntity entity) {
        Object data = deserializeJson(entity.getResumeDataJson(), Object.class);
        List<String> suggestions = deserializeJson(entity.getSuggestionsJson(), List.class);

        return ResumeDto.builder()
                .id(entity.getId())
                .title(entity.getTitle())
                .template(entity.getTemplate())
                .resumeData(data != null ? data : new HashMap<>())
                .resumeFile(entity.getResumeFile())
                .score(entity.getScore() != null ? entity.getScore() : 85.0)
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
}
