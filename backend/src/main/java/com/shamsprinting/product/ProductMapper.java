package com.shamsprinting.product;

import com.shamsprinting.product.dto.*;

import java.util.List;

public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductPublicSummaryDto toPublicSummary(Product product) {
        return new ProductPublicSummaryDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                null);
    }

    public static ProductPublicDetailDto toPublicDetail(Product product) {
        CategorySummaryDto category = new CategorySummaryDto(
                product.getCategory().getId(),
                product.getCategory().getNameAr(),
                product.getCategory().getNameEn());
        return new ProductPublicDetailDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                category,
                List.of());
    }

    public static ProductAdminDto toAdminDto(Product product) {
        return new ProductAdminDto(
                product.getId(),
                product.getCategory().getId(),
                product.getCategory().getNameEn(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                product.isFeatured(),
                product.isActive(),
                product.getDisplayOrder(),
                product.getCreatedAt(),
                product.getUpdatedAt());
    }
}
