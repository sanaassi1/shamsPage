package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    private ProductService service;

    @BeforeEach
    void setUp() {
        service = new ProductService(productRepository, categoryRepository);
    }

    @Test
    void create_withUnknownCategoryId_throwsIllegalArgument() {
        UUID categoryId = UUID.randomUUID();
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.empty());

        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(categoryId);
        request.setNameAr("منتج");
        request.setNameEn("Product");

        assertThatThrownBy(() -> service.create(request)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void create_withValidCategory_savesActiveNonFeaturedProduct() {
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).nameEn("Cat").build();
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(productRepository.findTopByOrderByDisplayOrderDesc()).thenReturn(Optional.empty());
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(categoryId);
        request.setNameAr("منتج");
        request.setNameEn("Product");

        ProductAdminDto result = service.create(request);

        assertThat(result.isActive()).isTrue();
        assertThat(result.isFeatured()).isFalse();
        assertThat(result.categoryId()).isEqualTo(categoryId);
    }

    @Test
    void listByCategoryPublic_throwsWhenCategoryMissingOrInactive() {
        UUID categoryId = UUID.randomUUID();
        when(categoryRepository.findByIdAndIsActiveTrue(categoryId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.listByCategoryPublic(categoryId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listFeaturedPublic_delegatesToRepository() {
        when(productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc())
                .thenReturn(List.of());

        List<ProductPublicSummaryDto> result = service.listFeaturedPublic();

        assertThat(result).isEmpty();
        verify(productRepository).findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();
    }
}
