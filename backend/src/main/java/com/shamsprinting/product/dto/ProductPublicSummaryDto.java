package com.shamsprinting.product.dto;

import java.util.UUID;

public record ProductPublicSummaryDto(
        UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        String mainImageUrl
) {
}
