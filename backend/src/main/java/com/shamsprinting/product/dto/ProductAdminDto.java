package com.shamsprinting.product.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ProductAdminDto(
        UUID id,
        UUID categoryId,
        String categoryNameEn,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        boolean isFeatured,
        boolean isActive,
        int displayOrder,
        Instant createdAt,
        Instant updatedAt,
        List<ProductImageDto> images
) {
}
