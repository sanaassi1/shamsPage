package com.shamsprinting.category;

import com.shamsprinting.category.dto.CategoryAdminDto;
import com.shamsprinting.category.dto.CategoryPublicDto;

public final class CategoryMapper {

    private CategoryMapper() {
    }

    public static CategoryPublicDto toPublicDto(Category category) {
        return new CategoryPublicDto(
                category.getId(),
                category.getNameAr(),
                category.getNameEn(),
                category.getDescriptionAr(),
                category.getDescriptionEn(),
                category.getImageUrl());
    }

    public static CategoryAdminDto toAdminDto(Category category) {
        return new CategoryAdminDto(
                category.getId(),
                category.getNameAr(),
                category.getNameEn(),
                category.getDescriptionAr(),
                category.getDescriptionEn(),
                category.getImageUrl(),
                category.isActive(),
                category.getDisplayOrder(),
                category.getCreatedAt(),
                category.getUpdatedAt());
    }
}
