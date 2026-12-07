package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ConflictException;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.ProductRepository;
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
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    private CategoryService service;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        service = new CategoryService(categoryRepository, productRepository);
    }

    @Test
    void getPublic_throwsWhenInactiveOrMissing() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findByIdAndIsActiveTrue(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getPublic(id)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void create_assignsNextDisplayOrderAndActiveTrue() {
        when(categoryRepository.findTopByOrderByDisplayOrderDesc())
                .thenReturn(Optional.of(Category.builder().displayOrder(3).build()));
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        CategoryUpsertRequest request = new CategoryUpsertRequest();
        request.setNameAr("فئة جديدة");
        request.setNameEn("New Category");

        CategoryAdminDto result = service.create(request);

        assertThat(result.displayOrder()).isEqualTo(4);
        assertThat(result.isActive()).isTrue();
        assertThat(result.nameEn()).isEqualTo("New Category");
    }

    @Test
    void delete_blockedWhenProductsExist() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(Category.builder().id(id).build()));
        when(productRepository.existsByCategoryId(id)).thenReturn(true);

        assertThatThrownBy(() -> service.delete(id)).isInstanceOf(ConflictException.class);
        verify(categoryRepository, never()).deleteById(any());
    }

    @Test
    void delete_succeedsWhenNoProductsAssigned() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(Category.builder().id(id).build()));
        when(productRepository.existsByCategoryId(id)).thenReturn(false);

        service.delete(id);

        verify(categoryRepository).deleteById(id);
    }

    @Test
    void reorder_updatesDisplayOrderForEachItem() {
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        Category categoryA = Category.builder().id(a).displayOrder(0).build();
        Category categoryB = Category.builder().id(b).displayOrder(1).build();
        when(categoryRepository.findById(a)).thenReturn(Optional.of(categoryA));
        when(categoryRepository.findById(b)).thenReturn(Optional.of(categoryB));

        ReorderItem itemA = new ReorderItem();
        itemA.setId(a);
        itemA.setDisplayOrder(5);
        ReorderItem itemB = new ReorderItem();
        itemB.setId(b);
        itemB.setDisplayOrder(6);

        service.reorder(List.of(itemA, itemB));

        assertThat(categoryA.getDisplayOrder()).isEqualTo(5);
        assertThat(categoryB.getDisplayOrder()).isEqualTo(6);
        verify(categoryRepository, times(2)).save(any(Category.class));
    }
}
