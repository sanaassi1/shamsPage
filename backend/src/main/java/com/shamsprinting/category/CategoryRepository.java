package com.shamsprinting.category;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {
    List<Category> findByIsActiveTrueOrderByDisplayOrderAsc();

    Optional<Category> findByIdAndIsActiveTrue(UUID id);

    List<Category> findAllByOrderByDisplayOrderAsc();

    java.util.Optional<Category> findTopByOrderByDisplayOrderDesc();
}
