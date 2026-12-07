package com.shamsprinting.category.dto;

public record CategoryPublicDto(
        java.util.UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        String imageUrl
) {
}
