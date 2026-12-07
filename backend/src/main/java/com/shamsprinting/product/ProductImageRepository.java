package com.shamsprinting.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {
    List<ProductImage> findByProductIdOrderByDisplayOrderAsc(UUID productId);

    Optional<ProductImage> findByIdAndProductId(UUID id, UUID productId);

    boolean existsByProductId(UUID productId);

    Optional<ProductImage> findTopByProductIdOrderByDisplayOrderDesc(UUID productId);

    Optional<ProductImage> findFirstByProductIdAndIsMainTrueOrderByDisplayOrderAsc(UUID productId);
}
