package com.jobaresure.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jobaresure.dto.auth.LoginRequest;
import com.jobaresure.dto.auth.RegisterJobSeekerRequest;
import com.jobaresure.entity.User;
import com.jobaresure.repository.UserRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
public class AuthenticationIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setup() {
        mockMvc = MockMvcBuilders
                .webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    @Test
    @DisplayName("TEST 1 & 2: Signup new user -> HTTP success, Login immediately -> HTTP success")
    void testSignupAndImmediateLoginSuccess() throws Exception {
        String email = "test.signup.immediate@example.com";
        String password = "SecurePassword123!";

        RegisterJobSeekerRequest reg = new RegisterJobSeekerRequest();
        reg.setFirstName("John");
        reg.setLastName("Doe");
        reg.setEmail(email);
        reg.setPhone("+15550001111");
        reg.setPassword(password);

        // TEST 1: Signup
        mockMvc.perform(post("/api/v1/auth/register/job-seeker")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").exists());

        // TEST 2: Login immediately
        LoginRequest login = new LoginRequest();
        login.setEmail(email);
        login.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").exists());
    }

    @Test
    @DisplayName("TEST 3: Login with incorrect password -> HTTP 401")
    void testLoginWithIncorrectPassword() throws Exception {
        String email = "test.wrong.pass@example.com";
        String password = "CorrectPassword123!";

        RegisterJobSeekerRequest reg = new RegisterJobSeekerRequest();
        reg.setFirstName("Jane");
        reg.setLastName("Smith");
        reg.setEmail(email);
        reg.setPhone("+15550002222");
        reg.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/register/job-seeker")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        LoginRequest login = new LoginRequest();
        login.setEmail(email);
        login.setPassword("WrongPassword999!");

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("TEST 4: Login with unknown email -> HTTP 401")
    void testLoginWithUnknownEmail() throws Exception {
        LoginRequest login = new LoginRequest();
        login.setEmail("unknown.email.nonexistent@example.com");
        login.setPassword("SomePassword123!");

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    @DisplayName("TEST 5 & 6: Password stored securely as BCrypt and encoded exactly once")
    void testPasswordSecurityAndSingleEncoding() throws Exception {
        String email = "test.hash.security@example.com";
        String rawPassword = "MySecretPassword123!";

        RegisterJobSeekerRequest reg = new RegisterJobSeekerRequest();
        reg.setFirstName("Alice");
        reg.setLastName("Bob");
        reg.setEmail(email);
        reg.setPhone("+15550003333");
        reg.setPassword(rawPassword);

        mockMvc.perform(post("/api/v1/auth/register/job-seeker")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        Optional<User> userOpt = userRepository.findByEmail(email);
        assertTrue(userOpt.isPresent(), "User should exist in database");
        User user = userOpt.get();

        String storedHash = user.getPasswordHash();

        // TEST 5: Never plaintext, starts with BCrypt prefix $2a$ or $2b$, length >= 60
        assertNotEquals(rawPassword, storedHash, "Password must not be plaintext");
        assertTrue(storedHash.startsWith("$2a$") || storedHash.startsWith("$2b$"), "Password must be BCrypt hashed");
        assertTrue(storedHash.length() >= 60, "BCrypt hash length should be at least 60 characters");

        // TEST 6: Encoded exactly once -> rawPassword matches storedHash
        assertTrue(passwordEncoder.matches(rawPassword, storedHash), "Raw password must match stored BCrypt hash");
        assertFalse(passwordEncoder.matches(storedHash, storedHash), "Double hashing check: hash must not match hash");
    }

    @Test
    @DisplayName("TEST 7 & 8: Newly created and existing accounts can authenticate")
    void testNewlyCreatedAndExistingAccountCanAuthenticate() throws Exception {
        String email = "test.account.auth@example.com";
        String password = "AuthPassword123!";

        RegisterJobSeekerRequest reg = new RegisterJobSeekerRequest();
        reg.setFirstName("Charlie");
        reg.setLastName("Brown");
        reg.setEmail(email);
        reg.setPhone("+15550004444");
        reg.setPassword(password);

        // Created account
        mockMvc.perform(post("/api/v1/auth/register/job-seeker")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        // Authenticate 1st time
        LoginRequest login1 = new LoginRequest();
        login1.setEmail(email);
        login1.setPassword(password);
        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(login1)))
                .andExpect(status().isOk());

        // Authenticate 2nd time (Existing account)
        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(login1)))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("TEST 9: Case/whitespace handling follows normalized email policy")
    void testCaseAndWhitespaceEmailHandling() throws Exception {
        String originalEmail = "  CaseTest.User@Example.COM  ";
        String normalizedEmail = "casetest.user@example.com";
        String password = "CasePassword123!";

        RegisterJobSeekerRequest reg = new RegisterJobSeekerRequest();
        reg.setFirstName("Case");
        reg.setLastName("Tester");
        reg.setEmail(originalEmail);
        reg.setPhone("+15550005555");
        reg.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/register/job-seeker")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        // Login with uppercase/whitespace
        LoginRequest loginMixedCase = new LoginRequest();
        loginMixedCase.setEmail("  CASETEST.USER@EXAMPLE.COM  ");
        loginMixedCase.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginMixedCase)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        // Login with lowercase
        LoginRequest loginLower = new LoginRequest();
        loginLower.setEmail(normalizedEmail);
        loginLower.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(loginLower)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("TEST 10: JWT tokens (accessToken, refreshToken) are returned after successful authentication")
    void testJwtTokensReturnedOnLogin() throws Exception {
        String email = "test.jwt.tokens@example.com";
        String password = "JwtPassword123!";

        RegisterJobSeekerRequest reg = new RegisterJobSeekerRequest();
        reg.setFirstName("Jwt");
        reg.setLastName("Tester");
        reg.setEmail(email);
        reg.setPhone("+15550006666");
        reg.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/register/job-seeker")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isCreated());

        LoginRequest login = new LoginRequest();
        login.setEmail(email);
        login.setPassword(password);

        mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(login)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.data.refreshToken").isNotEmpty())
                .andExpect(jsonPath("$.data.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.data.user.email").value(email));
    }
}
