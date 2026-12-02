package com.jobaresure;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobaresure.dto.ApplyJobRequest;
import com.jobaresure.dto.auth.LoginRequest;
import com.jobaresure.dto.auth.RegisterCompanyRequest;
import com.jobaresure.dto.auth.RegisterJobSeekerRequest;
import com.jobaresure.dto.job.CreateJobRequest;
import com.jobaresure.entity.Employer;
import com.jobaresure.entity.Job;
import com.jobaresure.enums.job.JobStatus;
import com.jobaresure.enums.job.JobType;
import com.jobaresure.enums.WorkMode;
import com.jobaresure.repository.EmployerRepository;
import com.jobaresure.repository.JobRepository;
import com.jobaresure.service.AuthService;
import com.jobaresure.service.JobService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
public class ApplyJobIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AuthService authService;

    @Autowired
    private JobService jobService;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private EmployerRepository employerRepository;

    private String seekerEmail;
    private String companyEmail;
    private Job localJob;

    @BeforeEach
    void setup() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();

        long ts = System.currentTimeMillis();
        seekerEmail = "seeker." + ts + "@example.com";
        companyEmail = "company." + ts + "@example.com";

        // Register job seeker
        RegisterJobSeekerRequest seekerReq = new RegisterJobSeekerRequest();
        seekerReq.setFirstName("Jane");
        seekerReq.setLastName("Seeker");
        seekerReq.setEmail(seekerEmail);
        seekerReq.setPhone("+1" + (ts % 10000000000L));
        seekerReq.setPassword("Password123!");
        authService.registerJobSeeker(seekerReq);

        // Register company
        RegisterCompanyRequest compReq = new RegisterCompanyRequest();
        compReq.setFirstName("Bob");
        compReq.setLastName("Recruiter");
        compReq.setEmail(companyEmail);
        compReq.setPhone("+1" + ((ts + 1) % 10000000000L));
        compReq.setPassword("Password123!");
        compReq.setCompanyName("Test Company " + ts);
        compReq.setCompanyEmail("contact." + ts + "@testcompany.com");
        var authRes = authService.registerCompany(compReq);

        Employer employer = employerRepository.findById(authRes.getUser().getProfileId()).orElseThrow();

        // Create local job
        CreateJobRequest jobReq = new CreateJobRequest();
        jobReq.setJobTitle("Software Engineer");
        jobReq.setOrganizationId(employer.getOrganization().getId());
        jobReq.setPostedBy(employer.getId());
        jobReq.setJobType(JobType.full_time);
        jobReq.setWorkMode(WorkMode.remote);
        jobReq.setLocation("Remote");
        jobReq.setJobDescription("Exciting engineering position");
        var jobRes = jobService.createJob(jobReq);

        localJob = jobRepository.findByPublicId(jobRes.getPublicId()).orElseThrow();
        localJob.setStatus(JobStatus.active);
        jobRepository.save(localJob);
    }

    @Test
    @DisplayName("Applying to a locally created job with a UUID succeeds")
    void testApplyWithLocalJobUuid() throws Exception {
        // Authenticate as the registered job seeker
        LoginRequest login = new LoginRequest();
        login.setEmail(seekerEmail);
        login.setPassword("Password123!");
        var user = authService.login(login);
        String token = user.getAccessToken();

        ApplyJobRequest request = ApplyJobRequest.builder()
                .jobId(localJob.getId().toString())
                .resumeUrl("https://example.com/resume.pdf")
                .coverLetter("Excited about this role")
                .build();

        mockMvc.perform(post("/api/v1/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.jobId").value(localJob.getId().toString()))
                .andExpect(jsonPath("$.data.status").value("applied"));
    }

    @Test
    @DisplayName("Applying with invalid / nonexistent job ID returns 404 instead of 500")
    void testApplyWithNonexistentJobId() throws Exception {
        LoginRequest login = new LoginRequest();
        login.setEmail(seekerEmail);
        login.setPassword("Password123!");
        var user = authService.login(login);
        String token = user.getAccessToken();

        ApplyJobRequest request = ApplyJobRequest.builder()
                .jobId("NONEXISTENT-12345")
                .build();

        mockMvc.perform(post("/api/v1/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("Prevent duplicate applications with 409 Conflict")
    void testPreventDuplicateApplications() throws Exception {
        LoginRequest login = new LoginRequest();
        login.setEmail(seekerEmail);
        login.setPassword("Password123!");
        var user = authService.login(login);
        String token = user.getAccessToken();

        ApplyJobRequest request = ApplyJobRequest.builder()
                .jobId(localJob.getId().toString())
                .build();

        // First apply
        mockMvc.perform(post("/api/v1/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated());

        // Duplicate apply
        mockMvc.perform(post("/api/v1/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("You have already applied to this job"));
    }
}
