# ==========================================
# Stage 1: Build stage
# ==========================================
FROM eclipse-temurin:17-jdk AS builder

WORKDIR /app

# Copy Gradle wrapper and configuration for layer caching
COPY gradlew .
COPY gradle gradle
COPY build.gradle settings.gradle ./

# Convert line endings if on Windows & grant execution permissions
RUN sed -i 's/\r$//' ./gradlew && chmod +x ./gradlew

# Pre-fetch Gradle dependencies
RUN ./gradlew dependencies --no-daemon || true

# Copy application source code
COPY src src

# Build executable Spring Boot fat JAR, skipping tests for faster build
RUN ./gradlew clean bootJar -x test --no-daemon

# Copy boot JAR explicitly to avoid ambiguity with plain JARs
RUN cp build/libs/*-SNAPSHOT.jar /app/app.jar || cp build/libs/*.jar /app/app.jar

# ==========================================
# Stage 2: Production JRE Runtime
# ==========================================
FROM eclipse-temurin:17-jre AS runner

WORKDIR /app

# Install curl for container health checks
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Create dedicated non-root user for security
RUN groupadd -r spring && useradd -r -g spring -m -d /home/spring spring

# Copy compiled jar from builder stage
COPY --from=builder --chown=spring:spring /app/app.jar app.jar

# Create directory for file-backed H2 database or data storage
RUN mkdir -p /app/data && chown -R spring:spring /app

USER spring:spring

EXPOSE 8080

# Container-aware JVM memory configuration
ENV JAVA_OPTS="-XX:+UseContainerSupport -XX:MaxRAMPercentage=75.0"

# Healthcheck to verify Spring application responsiveness
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:${PORT:-8080}/swagger-ui.html || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
