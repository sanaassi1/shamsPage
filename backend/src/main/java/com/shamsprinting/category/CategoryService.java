package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ConflictException;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.image.ImageKitService;
import com.shamsprinting.image.ImageValidation;
import com.shamsprinting.image.dto.ImageKitUploadResult;
import com.shamsprinting.product.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final ImageKitService imageKitService;

    public CategoryService(CategoryRepository categoryRepository, ProductRepository productRepository,
                            ImageKitService imageKitService) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.imageKitService = imageKitService;
    }

    public List<CategoryPublicDto> listPublic() {
        return categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(CategoryMapper::toPublicDto)
                .toList();
    }

    public CategoryPublicDto getPublic(UUID id) {
        return categoryRepository.findByIdAndIsActiveTrue(id)
                .map(CategoryMapper::toPublicDto)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }

    public List<CategoryAdminDto> listAdmin() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(CategoryMapper::toAdminDto)
                .toList();
    }

    public CategoryAdminDto getAdmin(UUID id) {
        return CategoryMapper.toAdminDto(findOrThrow(id));
    }

    @Transactional
    public CategoryAdminDto create(CategoryUpsertRequest request) {
        int nextOrder = categoryRepository.findTopByOrderByDisplayOrderDesc()
                .map(c -> c.getDisplayOrder() + 1)
                .orElse(0);
        Category category = Category.builder()
                .nameAr(request.getNameAr())
                .nameEn(request.getNameEn())
                .descriptionAr(request.getDescriptionAr())
                .descriptionEn(request.getDescriptionEn())
                .isActive(true)
                .displayOrder(nextOrder)
                .build();
        return CategoryMapper.toAdminDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryAdminDto update(UUID id, CategoryUpsertRequest request) {
        Category category = findOrThrow(id);
        category.setNameAr(request.getNameAr());
        category.setNameEn(request.getNameEn());
        category.setDescriptionAr(request.getDescriptionAr());
        category.setDescriptionEn(request.getDescriptionEn());
        return CategoryMapper.toAdminDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryAdminDto setStatus(UUID id, boolean isActive) {
        Category category = findOrThrow(id);
        category.setActive(isActive);
        return CategoryMapper.toAdminDto(categoryRepository.save(category));
    }

    @Transactional
    public void reorder(List<ReorderItem> items) {
        for (ReorderItem item : items) {
            Category category = findOrThrow(item.getId());
            category.setDisplayOrder(item.getDisplayOrder());
            categoryRepository.save(category);
        }
    }

    @Transactional
    public String delete(UUID id) {
        Category category = findOrThrow(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new ConflictException("Cannot delete a category that still has products assigned to it.");
        }
        String fileId = category.getImagePublicId();
        categoryRepository.deleteById(category.getId());
        return fileId;
    }

    @Transactional
    public CategoryImageUpdateResult uploadImage(UUID id, MultipartFile file) {
        ImageValidation.validate(file);
        Category category = findOrThrow(id);
        String previousFileId = category.getImagePublicId();
        ImageKitUploadResult uploaded = imageKitService.upload(file, "categories");
        category.setImageUrl(uploaded.url());
        category.setImagePublicId(uploaded.fileId());
        CategoryAdminDto dto = CategoryMapper.toAdminDto(categoryRepository.save(category));
        return new CategoryImageUpdateResult(dto, previousFileId);
    }

    @Transactional
    public CategoryImageUpdateResult deleteImage(UUID id) {
        Category category = findOrThrow(id);
        String previousFileId = category.getImagePublicId();
        category.setImageUrl(null);
        category.setImagePublicId(null);
        CategoryAdminDto dto = CategoryMapper.toAdminDto(categoryRepository.save(category));
        return new CategoryImageUpdateResult(dto, previousFileId);
    }

    private Category findOrThrow(UUID id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }
}
