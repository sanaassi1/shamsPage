package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductImageRepository productImageRepository;

    @Mock
    private com.shamsprinting.image.ImageKitService imageKitService;

    private ProductService service;

    @BeforeEach
    void setUp() {
        service = new ProductService(productRepository, categoryRepository, productImageRepository, imageKitService);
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
    void update_withValidCategory_savesAllFieldsAndReturnsUpdatedDto() {
        UUID productId = UUID.randomUUID();
        UUID oldCategoryId = UUID.randomUUID();
        UUID newCategoryId = UUID.randomUUID();
        Category oldCategory = Category.builder().id(oldCategoryId).build();
        Category newCategory = Category.builder().id(newCategoryId).nameEn("New Cat").build();
        Product product = Product.builder().id(productId).category(oldCategory).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(newCategoryId)).thenReturn(Optional.of(newCategory));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());

        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(newCategoryId);
        request.setNameAr("منتج محدث");
        request.setNameEn("Updated Product");
        request.setDescriptionAr("وصف");
        request.setDescriptionEn("Description");

        ProductAdminDto result = service.update(productId, request);

        assertThat(result.categoryId()).isEqualTo(newCategoryId);
        assertThat(result.nameEn()).isEqualTo("Updated Product");
        assertThat(result.descriptionEn()).isEqualTo("Description");
        assertThat(product.getCategory()).isEqualTo(newCategory);
    }

    @Test
    void update_withUnknownCategoryId_throwsIllegalArgument() {
        UUID productId = UUID.randomUUID();
        UUID unknownCategoryId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(unknownCategoryId)).thenReturn(Optional.empty());

        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(unknownCategoryId);
        request.setNameAr("منتج");
        request.setNameEn("Product");

        assertThatThrownBy(() -> service.update(productId, request)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void setStatus_updatesActiveFlagAndReturnsUpdatedDto() {
        UUID productId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).nameEn("Cat").build();
        Product product = Product.builder().id(productId).isActive(true).category(category).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());

        ProductAdminDto result = service.setStatus(productId, false);

        assertThat(result.isActive()).isFalse();
        assertThat(product.isActive()).isFalse();
    }

    @Test
    void setFeatured_updatesFeaturedFlagAndReturnsUpdatedDto() {
        UUID productId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).nameEn("Cat").build();
        Product product = Product.builder().id(productId).isFeatured(false).category(category).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());

        ProductAdminDto result = service.setFeatured(productId, true);

        assertThat(result.isFeatured()).isTrue();
        assertThat(product.isFeatured()).isTrue();
    }

    @Test
    void reorder_updatesDisplayOrderForEachItem() {
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        Product productA = Product.builder().id(a).displayOrder(0).build();
        Product productB = Product.builder().id(b).displayOrder(1).build();
        when(productRepository.findById(a)).thenReturn(Optional.of(productA));
        when(productRepository.findById(b)).thenReturn(Optional.of(productB));

        ReorderItem itemA = new ReorderItem();
        itemA.setId(a);
        itemA.setDisplayOrder(5);
        ReorderItem itemB = new ReorderItem();
        itemB.setId(b);
        itemB.setDisplayOrder(6);

        service.reorder(List.of(itemA, itemB));

        assertThat(productA.getDisplayOrder()).isEqualTo(5);
        assertThat(productB.getDisplayOrder()).isEqualTo(6);
        verify(productRepository, times(2)).save(any(Product.class));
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

    @Test
    void delete_withImages_returnsAllImagekitFileIdsForCleanup() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        ProductImage imageA = ProductImage.builder().id(UUID.randomUUID()).imagekitFileId("file-a").build();
        ProductImage imageB = ProductImage.builder().id(UUID.randomUUID()).imagekitFileId("file-b").build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId))
                .thenReturn(List.of(imageA, imageB));

        List<String> fileIds = service.delete(productId);

        assertThat(fileIds).containsExactly("file-a", "file-b");
        verify(productRepository).deleteById(productId);
    }

    @Test
    void delete_withNoImages_returnsEmptyList() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());

        List<String> fileIds = service.delete(productId);

        assertThat(fileIds).isEmpty();
        verify(productRepository).deleteById(productId);
    }

    @Test
    void uploadImages_validatesAllFilesBeforeUploadingAny() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));

        org.springframework.mock.web.MockMultipartFile validFile =
                new org.springframework.mock.web.MockMultipartFile("files", "a.jpg", "image/jpeg", new byte[]{1});
        org.springframework.mock.web.MockMultipartFile invalidFile =
                new org.springframework.mock.web.MockMultipartFile("files", "b.txt", "text/plain", new byte[]{1});

        assertThatThrownBy(() -> service.uploadImages(productId, List.of(validFile, invalidFile)))
                .isInstanceOf(RuntimeException.class);

        verifyNoInteractions(imageKitService);
        verify(productImageRepository, never()).save(any());
    }

    @Test
    void uploadImages_firstImageBecomesMainAndOrderIncrements() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productImageRepository.findFirstByProductIdAndIsMainTrueOrderByDisplayOrderAsc(productId)).thenReturn(Optional.empty());
        when(productImageRepository.findTopByProductIdOrderByDisplayOrderDesc(productId)).thenReturn(Optional.empty());
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        when(imageKitService.upload(any(), eq("products/" + productId)))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/a.jpg", "file-a"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[]{1});

        service.uploadImages(productId, List.of(file));

        ArgumentCaptor<ProductImage> captor = ArgumentCaptor.forClass(ProductImage.class);
        verify(productImageRepository).save(captor.capture());
        assertThat(captor.getValue().isMain()).isTrue();
        assertThat(captor.getValue().getDisplayOrder()).isEqualTo(0);
        assertThat(captor.getValue().getImageUrl()).isEqualTo("https://ik.imagekit.io/demo/a.jpg");
    }

    @Test
    void uploadImages_doesNotOverrideExistingMainImage() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productImageRepository.findFirstByProductIdAndIsMainTrueOrderByDisplayOrderAsc(productId))
                .thenReturn(Optional.of(ProductImage.builder().isMain(true).build()));
        when(productImageRepository.findTopByProductIdOrderByDisplayOrderDesc(productId))
                .thenReturn(Optional.of(ProductImage.builder().displayOrder(0).build()));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        when(imageKitService.upload(any(), any()))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/b.jpg", "file-b"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "b.jpg", "image/jpeg", new byte[]{1});

        service.uploadImages(productId, List.of(file));

        ArgumentCaptor<ProductImage> captor = ArgumentCaptor.forClass(ProductImage.class);
        verify(productImageRepository).save(captor.capture());
        assertThat(captor.getValue().isMain()).isFalse();
        assertThat(captor.getValue().getDisplayOrder()).isEqualTo(1);
    }

    @Test
    void setMainImage_promotesTargetAndDemotesOthers() {
        UUID productId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        ProductImage target = ProductImage.builder().id(targetId).isMain(false).build();
        ProductImage other = ProductImage.builder().id(otherId).isMain(true).build();
        when(productImageRepository.findByIdAndProductId(targetId, productId)).thenReturn(Optional.of(target));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of(other, target));

        service.setMainImage(productId, targetId);

        assertThat(target.isMain()).isTrue();
        assertThat(other.isMain()).isFalse();
        verify(productImageRepository).saveAll(List.of(other, target));
    }

    @Test
    void setMainImage_throwsWhenImageNotFoundForProduct() {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        when(productImageRepository.findByIdAndProductId(imageId, productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.setMainImage(productId, imageId))
                .isInstanceOf(com.shamsprinting.common.ResourceNotFoundException.class);
    }

    @Test
    void deleteImageRecord_promotesFirstRemainingImageWhenDeletedWasMain() {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        ProductImage toDelete = ProductImage.builder().id(imageId).isMain(true).imagekitFileId("file-x").build();
        ProductImage remaining = ProductImage.builder().id(UUID.randomUUID()).isMain(false).build();
        when(productImageRepository.findByIdAndProductId(imageId, productId)).thenReturn(Optional.of(toDelete));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of(remaining));

        var result = service.deleteImageRecord(productId, imageId);

        assertThat(result.imagekitFileId()).isEqualTo("file-x");
        assertThat(remaining.isMain()).isTrue();
        verify(productImageRepository).delete(toDelete);
        verify(productImageRepository).save(remaining);
        verifyNoInteractions(imageKitService);
    }

    @Test
    void deleteImageRecord_doesNotPromoteWhenDeletedImageWasNotMain() {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        ProductImage toDelete = ProductImage.builder().id(imageId).isMain(false).imagekitFileId("file-y").build();
        ProductImage remaining = ProductImage.builder().id(UUID.randomUUID()).isMain(true).build();
        when(productImageRepository.findByIdAndProductId(imageId, productId)).thenReturn(Optional.of(toDelete));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of(remaining));

        service.deleteImageRecord(productId, imageId);

        assertThat(remaining.isMain()).isTrue();
        verify(productImageRepository, never()).save(any());
    }
}
