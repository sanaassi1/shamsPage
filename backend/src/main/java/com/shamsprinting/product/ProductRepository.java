package com.shamsprinting.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
    boolean existsByCategoryId(UUID categoryId);

    List<Product> findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(UUID categoryId);

    List<Product> findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();

    Optional<Product> findByIdAndIsActiveTrue(UUID id);

    List<Product> findTop5ByOrderByCreatedAtDesc();

    List<Product> findAllByOrderByDisplayOrderAsc();

    Optional<Product> findTopByOrderByDisplayOrderDesc();
}
