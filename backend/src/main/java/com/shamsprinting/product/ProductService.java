package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public List<ProductPublicSummaryDto> listFeaturedPublic() {
        return productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc().stream()
                .map(ProductMapper::toPublicSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductPublicSummaryDto> listByCategoryPublic(UUID categoryId) {
        categoryRepository.findByIdAndIsActiveTrue(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        return productRepository.findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(categoryId).stream()
                .map(ProductMapper::toPublicSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductPublicDetailDto getPublic(UUID id) {
        return productRepository.findByIdAndIsActiveTrue(id)
                .map(ProductMapper::toPublicDetail)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    @Transactional(readOnly = true)
    public List<ProductAdminDto> listAdmin() {
        return productRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(ProductMapper::toAdminDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductAdminDto getAdmin(UUID id) {
        return ProductMapper.toAdminDto(findOrThrow(id));
    }

    @Transactional
    public ProductAdminDto create(ProductUpsertRequest request) {
        Category category = requireCategory(request.getCategoryId());
        int nextOrder = productRepository.findTopByOrderByDisplayOrderDesc()
                .map(p -> p.getDisplayOrder() + 1)
                .orElse(0);
        Product product = Product.builder()
                .category(category)
                .nameAr(request.getNameAr())
                .nameEn(request.getNameEn())
                .descriptionAr(request.getDescriptionAr())
                .descriptionEn(request.getDescriptionEn())
                .isActive(true)
                .isFeatured(false)
                .displayOrder(nextOrder)
                .build();
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto update(UUID id, ProductUpsertRequest request) {
        Product product = findOrThrow(id);
        product.setCategory(requireCategory(request.getCategoryId()));
        product.setNameAr(request.getNameAr());
        product.setNameEn(request.getNameEn());
        product.setDescriptionAr(request.getDescriptionAr());
        product.setDescriptionEn(request.getDescriptionEn());
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto setStatus(UUID id, boolean isActive) {
        Product product = findOrThrow(id);
        product.setActive(isActive);
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto setFeatured(UUID id, boolean isFeatured) {
        Product product = findOrThrow(id);
        product.setFeatured(isFeatured);
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public void reorder(List<ReorderItem> items) {
        for (ReorderItem item : items) {
            Product product = findOrThrow(item.getId());
            product.setDisplayOrder(item.getDisplayOrder());
            productRepository.save(product);
        }
    }

    @Transactional
    public void delete(UUID id) {
        Product product = findOrThrow(id);
        productRepository.deleteById(product.getId());
    }

    private Category requireCategory(UUID categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "categoryId does not reference an existing category: " + categoryId));
    }

    private Product findOrThrow(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }
}
