package com.shamsprinting.dashboard;

import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.dashboard.dto.DashboardSummaryDto;
import com.shamsprinting.product.ProductMapper;
import com.shamsprinting.product.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public DashboardService(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getSummary() {
        return new DashboardSummaryDto(
                categoryRepository.count(),
                productRepository.count(),
                productRepository.findTop5ByOrderByCreatedAtDesc().stream().map(ProductMapper::toAdminDto).toList(),
                productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc().stream()
                        .map(ProductMapper::toAdminDto).toList());
    }
}
