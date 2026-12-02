package com.jobaresure.repository;

import com.jobaresure.entity.ResumeEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ResumeRepository extends JpaRepository<ResumeEntity, Long> {
    List<ResumeEntity> findByUserIdOrderByIdDesc(UUID userId);
    Optional<ResumeEntity> findByIdAndUserId(Long id, UUID userId);
}
