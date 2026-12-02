package com.jobaresure.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "resumes", indexes = {
        @Index(name = "idx_resumes_user_id", columnList = "user_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResumeEntity extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", columnDefinition = "CHAR(36)", nullable = false)
    private UUID userId;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, length = 100)
    private String template;

    @Column(name = "resume_data", columnDefinition = "LONGTEXT")
    private String resumeDataJson;

    @Column
    private Double score;

    @Column(name = "suggestions", columnDefinition = "TEXT")
    private String suggestionsJson;

    @Column(name = "resume_file", length = 500)
    private String resumeFile;
}
