package com.coxioxiInc.Budget.repositories;

import com.coxioxiInc.Budget.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.awt.*;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CategoryRepository extends JpaRepository<Category, UUID> {
    Optional<Category> deleteByIdAndUserId(UUID categoryId, UUID userId);

    Optional<Category> findByIdAndUserId(UUID categoryId, UUID userId);

    Optional<Category> findByNameAndUserId(String name, UUID userId);

    List<Category> findAllByUserId(UUID userId);

    @Query("SELECT COALESCE(MAX(c.nonFixedDisplayOrder), -1) FROM Category c WHERE c.userId = :userId")
    int findMaxNonFixedDisplayOrderByUserId(@Param("userId") UUID userId);

    @Query("SELECT COALESCE(MAX(c.fixedDisplayOrder), -1) FROM Category c WHERE c.userId = :userId")
    int findMaxFixedDisplayOrderByUserId(@Param("userId") UUID userId);

    Optional<Category> findByNameAndColorAndUserId(String name, Color color, UUID userId);
}
