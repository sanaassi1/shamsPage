package com.shamsprinting.category.dto;

import java.time.Instant;
import java.util.UUID;

public record CategoryAdminDto(
        UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        String imageUrl,
        boolean isActive,
        int displayOrder,
        Instant createdAt,
        Instant updatedAt
) {
}
