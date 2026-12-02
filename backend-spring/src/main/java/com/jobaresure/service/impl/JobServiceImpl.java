package com.jobaresure.service.impl;

import com.jobaresure.dto.job.*;
import com.jobaresure.entity.Employer;
import com.jobaresure.entity.Job;
import com.jobaresure.entity.Organization;
import com.jobaresure.enums.job.JobStatus;
import com.jobaresure.exception.BadRequestException;
import com.jobaresure.exception.ResourceNotFoundException;
import com.jobaresure.repository.EmployerRepository;
import com.jobaresure.repository.JobRepository;
import com.jobaresure.repository.OrganizationRepository;
import com.jobaresure.service.JobService;
import com.jobaresure.specification.JobSpecification;
import com.jobaresure.util.PublicIdGenerator;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
@Slf4j
public class JobServiceImpl implements JobService {

    @org.springframework.beans.factory.annotation.Value("${app.ai-service.url:http://localhost:8000}")
    private String aiServiceUrl;

    private String getAiBaseUrl() {
        if (aiServiceUrl == null || aiServiceUrl.isBlank()) {
            return "http://localhost:8000";
        }
        return aiServiceUrl.replaceAll("/+$", "");
    }

    private final JobRepository jobRepository;
    private final OrganizationRepository organizationRepository;
    private final EmployerRepository employerRepository;

    @Override
    public JobResponse createJob(CreateJobRequest request) {
        Organization organization = organizationRepository.findById(request.getOrganizationId())
                .orElseThrow(() -> new ResourceNotFoundException("Organization", "id", request.getOrganizationId()));

        Employer employer = employerRepository.findById(request.getPostedBy())
                .orElseThrow(() -> new ResourceNotFoundException("Employer", "id", request.getPostedBy()));

        if (!employer.getOrganization().getId().equals(organization.getId())) {
            throw new BadRequestException("Employer does not belong to this organization");
        }

        String publicId;
        do {
            publicId = PublicIdGenerator.generate("JOB_");
        } while (jobRepository.existsByPublicId(publicId));

        Job job = Job.builder()
                .publicId(publicId)
                .jobTitle(request.getJobTitle())
                .organization(organization)
                .postedBy(employer)
                .jobType(request.getJobType())
                .workMode(request.getWorkMode())
                .location(request.getLocation())
                .salaryMin(request.getSalaryMin())
                .salaryMax(request.getSalaryMax())
                .experienceMin(request.getExperienceMin())
                .experienceMax(request.getExperienceMax())
                .applicationDeadline(request.getApplicationDeadline())
                .jobDescription(request.getJobDescription())
                .status(JobStatus.draft)
                .build();

        Job saved = jobRepository.save(job);
        return mapToResponse(saved);
    }

    @Override
    public JobResponse getJobByPublicId(String publicId) {
        Job job = findOrSyncJob(publicId);
        if (job != null) {
            return mapToResponse(job);
        }

        throw new ResourceNotFoundException("Job", "publicId", publicId);
    }

    @Override
    public Job findOrSyncJob(String identifier) {
        if (identifier == null || identifier.isBlank()) {
            return null;
        }
        String cleanId = identifier.trim();

        // 1. Try finding by UUID if identifier is in UUID format
        try {
            UUID uuid = UUID.fromString(cleanId);
            Optional<Job> byId = jobRepository.findById(uuid);
            if (byId.isPresent()) {
                return byId.get();
            }
        } catch (IllegalArgumentException ignored) {
            // Not a UUID format
        }

        // 2. Try finding by publicId in local database
        Optional<Job> byPublicId = jobRepository.findByPublicId(cleanId);
        if (byPublicId.isPresent()) {
            return byPublicId.get();
        }

        // 3. If not found locally, fetch & synchronize from Python AI backend
        try {
            String pyId = cleanId.replace("JOB_", "").replace("EXT-", "").trim();
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            Map pyJob = restTemplate.getForObject(getAiBaseUrl() + "/api/jobs/" + pyId, Map.class);
            if (pyJob != null) {
                String extId = pyJob.get("external_job_id") != null ? (String) pyJob.get("external_job_id")
                        : "EXT-" + pyJob.get("id");
                Optional<Job> existing = jobRepository.findByPublicId(extId);
                if (existing.isPresent()) {
                    return existing.get();
                }
                return persistExternalPyJob(pyJob, extId);
            }
        } catch (Exception e) {
            log.warn("Could not sync external job by identifier {}: {}", cleanId, e.getMessage());
        }

        return null;
    }

    private Job persistExternalPyJob(Map pyJob, String extId) {
        Map comp = (Map) pyJob.get("company");
        String compName = comp != null && comp.get("name") != null ? (String) comp.get("name") : "External Employer";

        Organization org = organizationRepository.findByCompanyName(compName).orElseGet(() -> {
            String orgPublicId = PublicIdGenerator.generate("ORG_");
            String slug = compName.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
            if (slug.isEmpty())
                slug = "org-" + System.currentTimeMillis();
            String finalSlug = slug;
            int suffix = 1;
            while (organizationRepository.findByCompanySlug(finalSlug).isPresent()) {
                finalSlug = slug + "-" + suffix++;
            }
            return organizationRepository.save(Organization.builder()
                    .publicId(orgPublicId)
                    .companyName(compName)
                    .companySlug(finalSlug)
                    .companyEmail("jobs@" + slug + ".com")
                    .status(com.jobaresure.enums.Status.active)
                    .isVerified(true)
                    .build());
        });

        Employer employer = employerRepository.findByOrganizationId(org.getId(), PageRequest.of(0, 1))
                .stream().findFirst().orElseGet(() -> {
                    String empEmail = "recruiter." + org.getPublicId().toLowerCase() + "@jobaresure.com";
                    if (employerRepository.existsByEmail(empEmail)) {
                        empEmail = "recruiter." + UUID.randomUUID().toString().substring(0, 8) + "@jobaresure.com";
                    }
                    return employerRepository.save(Employer.builder()
                            .organization(org)
                            .firstName(compName)
                            .lastName("Recruiter")
                            .email(empEmail)
                            .status(com.jobaresure.enums.EmployerStatus.active)
                            .role(com.jobaresure.enums.EmployerRole.recruiter)
                            .build());
                });

        Number salMin = (Number) pyJob.getOrDefault("salary_min", 80000);
        Number salMax = (Number) pyJob.getOrDefault("salary_max", 140000);
        String sourceUrl = (String) pyJob.get("source_url");
        String title = (String) pyJob.getOrDefault("title", "Discovered Job Position");
        String desc = (String) pyJob.getOrDefault("description", "No description provided.");
        String loc = (String) pyJob.getOrDefault("location", "Remote");

        Job job = Job.builder()
                .publicId(extId)
                .jobTitle(title)
                .organization(org)
                .postedBy(employer)
                .jobType(com.jobaresure.enums.job.JobType.full_time)
                .workMode(com.jobaresure.enums.WorkMode.remote)
                .location(loc)
                .salaryMin(BigDecimal.valueOf(salMin != null ? salMin.doubleValue() : 80000))
                .salaryMax(BigDecimal.valueOf(salMax != null ? salMax.doubleValue() : 140000))
                .salaryCurrency("USD")
                .jobDescription(desc)
                .externalJobUrl(sourceUrl)
                .status(com.jobaresure.enums.job.JobStatus.active)
                .publishedAt(LocalDateTime.now())
                .totalApplications(0)
                .viewsCount(0)
                .build();

        return jobRepository.save(job);
    }

    @Override
    public Page<JobListResponse> getAllJobs(Pageable pageable) {
        return searchJobs(new JobSearchCriteria(), pageable);
    }

    @Override
    public JobResponse updateJob(String publicId, UpdateJobRequest request) {
        Job job = jobRepository.findByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "publicId", publicId));

        if (request.getJobTitle() != null)
            job.setJobTitle(request.getJobTitle());
        if (request.getLocation() != null)
            job.setLocation(request.getLocation());
        if (request.getSalaryMin() != null)
            job.setSalaryMin(request.getSalaryMin());
        if (request.getSalaryMax() != null)
            job.setSalaryMax(request.getSalaryMax());
        if (request.getExperienceMin() != null)
            job.setExperienceMin(request.getExperienceMin());
        if (request.getExperienceMax() != null)
            job.setExperienceMax(request.getExperienceMax());
        if (request.getJobDescription() != null)
            job.setJobDescription(request.getJobDescription());
        if (request.getIsFeatured() != null)
            job.setIsFeatured(request.getIsFeatured());
        if (request.getIsUrgent() != null)
            job.setIsUrgent(request.getIsUrgent());

        Job updated = jobRepository.save(job);
        return mapToResponse(updated);
    }

    @Override
    public JobResponse updateStatus(String publicId, JobStatus status) {
        Job job = jobRepository.findByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "publicId", publicId));

        job.setStatus(status);
        if (status == JobStatus.active) {
            job.setPublishedAt(LocalDateTime.now());
        }
        if (status == JobStatus.closed) {
            job.setClosedAt(LocalDateTime.now());
        }

        Job updated = jobRepository.save(job);
        return mapToResponse(updated);
    }

    @Override
    public void deleteJob(String publicId) {
        Job job = jobRepository.findByPublicId(publicId)
                .orElseThrow(() -> new ResourceNotFoundException("Job", "publicId", publicId));
        jobRepository.delete(job);
    }

    @Override
    @Transactional
    public Page<JobListResponse> searchJobs(JobSearchCriteria criteria, Pageable pageable) {
        if (criteria == null) {
            criteria = new JobSearchCriteria();
        }
        if (criteria.getStatus() == null) {
            criteria.setStatus(JobStatus.active);
        }

        // Native jobs in local database have externalJobUrl IS NULL
        Specification<Job> nativeSpec = JobSpecification.filterBy(criteria)
                .and((root, query, cb) -> cb.isNull(root.get("externalJobUrl")));
        long nativeTotal = jobRepository.count(nativeSpec);

        int pageSize = pageable.getPageSize();
        long pageOffset = pageable.getOffset();

        List<JobListResponse> pageContent = new java.util.ArrayList<>();

        // 1. If the current page window overlaps with native jobs, query local slice
        if (pageOffset < nativeTotal) {
            int localPage = (int) (pageOffset / pageSize);
            Page<Job> localSlice = jobRepository.findAll(nativeSpec,
                    PageRequest.of(localPage, pageSize, pageable.getSort()));
            for (Job nj : localSlice.getContent()) {
                pageContent.add(mapToListResponse(nj));
            }
        }

        int neededFromExternal = pageSize - pageContent.size();
        long pyOffset = Math.max(0, pageOffset - nativeTotal);

        int totalPyJobs = 0;
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            StringBuilder queryUrl = new StringBuilder(getAiBaseUrl()).append("/api/jobs/?offset=")
                    .append(pyOffset)
                    .append("&size=")
                    .append(neededFromExternal > 0 ? neededFromExternal : 1);

            if (criteria.getKeyword() != null && !criteria.getKeyword().isBlank()) {
                queryUrl.append("&search=").append(java.net.URLEncoder.encode(criteria.getKeyword().trim(),
                        java.nio.charset.StandardCharsets.UTF_8));
            }
            if (criteria.getLocation() != null && !criteria.getLocation().isBlank()) {
                queryUrl.append("&location=").append(java.net.URLEncoder.encode(criteria.getLocation().trim(),
                        java.nio.charset.StandardCharsets.UTF_8));
            }
            if (criteria.getJobType() != null) {
                queryUrl.append("&employment_type=").append(criteria.getJobType().name().toLowerCase());
            }
            if (criteria.getSalaryMin() != null) {
                queryUrl.append("&salary_min=").append(criteria.getSalaryMin().intValue());
            }
            if (criteria.getSalaryMax() != null) {
                queryUrl.append("&salary_max=").append(criteria.getSalaryMax().intValue());
            }

            Map pyResponse = restTemplate.getForObject(queryUrl.toString(), Map.class);
            if (pyResponse != null) {
                totalPyJobs = (Integer) pyResponse.getOrDefault("total", 0);
                if (neededFromExternal > 0) {
                    List<Map> pyJobsList = (List<Map>) pyResponse.get("jobs");
                    if (pyJobsList != null) {
                        for (Map pyJob : pyJobsList) {
                            if (pageContent.size() < pageSize) {
                                pageContent.add(mapPyJobToListResponse(pyJob));
                            }
                        }
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Could not fetch discovered jobs from Python AI backend: {}", e.getMessage());
        }

        long totalCombined = nativeTotal + totalPyJobs;
        return new org.springframework.data.domain.PageImpl<>(pageContent, pageable, totalCombined);
    }

    private JobListResponse mapPyJobToListResponse(Map pyJob) {
        Map comp = (Map) pyJob.get("company");
        String compName = comp != null ? (String) comp.getOrDefault("name", "External Employer") : "External Employer";
        String extId = pyJob.get("external_job_id") != null ? (String) pyJob.get("external_job_id")
                : "EXT-" + pyJob.get("id");
        Number salMin = (Number) pyJob.getOrDefault("salary_min", 80000);
        Number salMax = (Number) pyJob.getOrDefault("salary_max", 140000);

        return JobListResponse.builder()
                .publicId(extId)
                .jobTitle((String) pyJob.getOrDefault("title", "Software Position"))
                .organizationName(compName)
                .location((String) pyJob.getOrDefault("location", "Remote"))
                .jobType(com.jobaresure.enums.job.JobType.full_time)
                .workMode(com.jobaresure.enums.WorkMode.remote)
                .salaryMin(java.math.BigDecimal.valueOf(salMin != null ? salMin.doubleValue() : 80000))
                .salaryMax(java.math.BigDecimal.valueOf(salMax != null ? salMax.doubleValue() : 140000))
                .isFeatured(false)
                .isUrgent(false)
                .createdAt(LocalDateTime.now())
                .build();
    }

    private JobResponse mapPyJobToResponse(Map pyJob) {
        Map comp = (Map) pyJob.get("company");
        String compName = comp != null ? (String) comp.getOrDefault("name", "External Employer") : "External Employer";
        String extId = pyJob.get("external_job_id") != null ? (String) pyJob.get("external_job_id")
                : "EXT-" + pyJob.get("id");
        Number salMin = (Number) pyJob.getOrDefault("salary_min", 80000);
        Number salMax = (Number) pyJob.getOrDefault("salary_max", 140000);

        return JobResponse.builder()
                .publicId(extId)
                .jobTitle((String) pyJob.getOrDefault("title", "Software Position"))
                .organizationPublicId("ORG-EXT")
                .organizationName(compName)
                .postedByPublicId("EMP-EXT")
                .postedByName("Verified Job Discovery Agent")
                .jobType(com.jobaresure.enums.job.JobType.full_time)
                .workMode(com.jobaresure.enums.WorkMode.remote)
                .location((String) pyJob.getOrDefault("location", "Remote"))
                .salaryMin(java.math.BigDecimal.valueOf(salMin != null ? salMin.doubleValue() : 80000))
                .salaryMax(java.math.BigDecimal.valueOf(salMax != null ? salMax.doubleValue() : 140000))
                .salaryCurrency("USD")
                .jobDescription((String) pyJob.getOrDefault("description", "No description provided."))
                .status(com.jobaresure.enums.job.JobStatus.active)
                .isFeatured(false)
                .isUrgent(false)
                .externalJobUrl((String) pyJob.get("source_url"))
                .createdAt(LocalDateTime.now())
                .publishedAt(LocalDateTime.now())
                .build();
    }

    // ==================== MAPPERS ====================

    private JobResponse mapToResponse(Job job) {
        return JobResponse.builder()
                .id(job.getId())
                .publicId(job.getPublicId())
                .jobTitle(job.getJobTitle())
                .organizationPublicId(job.getOrganization() != null ? job.getOrganization().getPublicId() : null)
                .organizationName(job.getOrganization() != null ? job.getOrganization().getCompanyName() : null)
                .postedByPublicId(job.getPostedBy() != null ? job.getPostedBy().getId().toString() : null)
                .postedByName(job.getPostedBy() != null
                        ? job.getPostedBy().getFirstName() + " " + job.getPostedBy().getLastName()
                        : null)
                .jobType(job.getJobType())
                .workMode(job.getWorkMode())
                .location(job.getLocation())
                .salaryMin(job.getSalaryMin())
                .salaryMax(job.getSalaryMax())
                .salaryCurrency(job.getSalaryCurrency())
                .isSalaryVisible(job.getIsSalaryVisible())
                .experienceMin(job.getExperienceMin())
                .experienceMax(job.getExperienceMax())
                .applicationDeadline(job.getApplicationDeadline())
                .jobDescription(job.getJobDescription())
                .responsibilities(job.getResponsibilities())
                .requirements(job.getRequirements())
                .preferredQualifications(job.getPreferredQualifications())
                .benefits(job.getBenefits())
                .applicationInstructions(job.getApplicationInstructions())
                .numberOfOpenings(job.getNumberOfOpenings())
                .department(job.getDepartment())
                .seniorityLevel(job.getSeniorityLevel())
                .educationLevel(job.getEducationLevel())
                .status(job.getStatus())
                .isFeatured(job.getIsFeatured())
                .isUrgent(job.getIsUrgent())
                .totalApplications(job.getTotalApplications())
                .viewsCount(job.getViewsCount())
                .externalJobUrl(job.getExternalJobUrl())
                .createdAt(job.getCreatedAt())
                .updatedAt(job.getUpdatedAt())
                .publishedAt(job.getPublishedAt())
                .closedAt(job.getClosedAt())
                .build();
    }

    private JobListResponse mapToListResponse(Job job) {
        return JobListResponse.builder()
                .publicId(job.getPublicId())
                .jobTitle(job.getJobTitle())
                .organizationName(job.getOrganization().getCompanyName())
                .location(job.getLocation())
                .jobType(job.getJobType())
                .workMode(job.getWorkMode())
                .salaryMin(job.getSalaryMin())
                .salaryMax(job.getSalaryMax())
                .isFeatured(job.getIsFeatured())
                .isUrgent(job.getIsUrgent())
                .createdAt(job.getCreatedAt())
                .build();
    }
}
