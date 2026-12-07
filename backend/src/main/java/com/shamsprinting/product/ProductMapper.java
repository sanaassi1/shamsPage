package com.shamsprinting.product;

import com.shamsprinting.product.dto.*;

import java.util.List;

public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductPublicSummaryDto toPublicSummary(Product product, String mainImageUrl) {
        return new ProductPublicSummaryDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                mainImageUrl);
    }

    public static ProductPublicDetailDto toPublicDetail(Product product, List<String> imageUrls) {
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
                imageUrls);
    }

    public static ProductAdminDto toAdminDto(Product product) {
        return toAdminDto(product, List.of());
    }

    public static ProductAdminDto toAdminDto(Product product, List<ProductImageDto> images) {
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
                product.getUpdatedAt(),
                images);
    }

    public static ProductImageDto toImageDto(ProductImage image) {
        return new ProductImageDto(image.getId(), image.getImageUrl(), image.isMain(), image.getDisplayOrder());
    }
}
