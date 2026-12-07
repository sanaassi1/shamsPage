package com.shamsprinting.product;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
    boolean existsByCategoryId(UUID categoryId);

    List<Product> findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(UUID categoryId);

    @EntityGraph(attributePaths = "category")
    List<Product> findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();

    Optional<Product> findByIdAndIsActiveTrue(UUID id);

    @EntityGraph(attributePaths = "category")
    List<Product> findTop5ByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = "category")
    List<Product> findAllByOrderByDisplayOrderAsc();

    Optional<Product> findTopByOrderByDisplayOrderDesc();
}
