package com.shamsprinting.dashboard.dto;

import com.shamsprinting.product.dto.ProductAdminDto;

import java.util.List;

public record DashboardSummaryDto(
        long totalCategories,
        long totalProducts,
        List<ProductAdminDto> recentProducts,
        List<ProductAdminDto> featuredProducts) {
}
