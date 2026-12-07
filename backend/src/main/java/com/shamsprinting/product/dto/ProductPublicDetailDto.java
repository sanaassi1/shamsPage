package com.shamsprinting.product.dto;

import java.util.List;
import java.util.UUID;

public record ProductPublicDetailDto(
        UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        CategorySummaryDto category,
        List<String> imageUrls
) {
}
