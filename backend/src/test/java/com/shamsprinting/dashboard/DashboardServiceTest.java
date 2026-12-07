package com.shamsprinting.dashboard;

import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.product.Product;
import com.shamsprinting.product.ProductRepository;
import com.shamsprinting.category.Category;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    private DashboardService service;

    @BeforeEach
    void setUp() {
        service = new DashboardService(categoryRepository, productRepository);
    }

    @Test
    void getSummary_aggregatesRealRepositoryData() {
        Category category = Category.builder().nameAr("فئة").nameEn("Cat").build();
        Product recent = Product.builder().category(category).nameAr("م").nameEn("Recent").isActive(true).build();
        Product featured = Product.builder().category(category).nameAr("م").nameEn("Featured").isActive(true).isFeatured(true).build();

        when(categoryRepository.count()).thenReturn(3L);
        when(productRepository.count()).thenReturn(10L);
        when(productRepository.findTop5ByOrderByCreatedAtDesc()).thenReturn(List.of(recent));
        when(productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc()).thenReturn(List.of(featured));

        var summary = service.getSummary();

        assertThat(summary.totalCategories()).isEqualTo(3L);
        assertThat(summary.totalProducts()).isEqualTo(10L);
        assertThat(summary.recentProducts()).extracting("nameEn").containsExactly("Recent");
        assertThat(summary.featuredProducts()).extracting("nameEn").containsExactly("Featured");
    }
}
