package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.ImageKitService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {

    private static final Logger log = LoggerFactory.getLogger(AdminCategoryController.class);

    private final CategoryService categoryService;
    private final ImageKitService imageKitService;

    public AdminCategoryController(CategoryService categoryService, ImageKitService imageKitService) {
        this.categoryService = categoryService;
        this.imageKitService = imageKitService;
    }

    @GetMapping
    public List<CategoryAdminDto> list() {
        return categoryService.listAdmin();
    }

    @GetMapping("/{id}")
    public CategoryAdminDto getById(@PathVariable UUID id) {
        return categoryService.getAdmin(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryAdminDto create(@Valid @RequestBody CategoryUpsertRequest request) {
        return categoryService.create(request);
    }

    @PutMapping("/{id}")
    public CategoryAdminDto update(@PathVariable UUID id, @Valid @RequestBody CategoryUpsertRequest request) {
        return categoryService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public CategoryAdminDto setStatus(@PathVariable UUID id, @Valid @RequestBody StatusUpdateRequest request) {
        return categoryService.setStatus(id, request.getIsActive());
    }

    @PatchMapping("/reorder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ReorderRequest request) {
        categoryService.reorder(request.getItems());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        String fileId = categoryService.delete(id);
        deleteOldImageIfPresent(fileId);
    }

    @PostMapping(value = "/{id}/image", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public CategoryAdminDto uploadImage(@PathVariable UUID id,
                                         @RequestParam("file") MultipartFile file) {
        var result = categoryService.uploadImage(id, file);
        deleteOldImageIfPresent(result.previousFileId());
        return result.category();
    }

    @DeleteMapping("/{id}/image")
    public CategoryAdminDto deleteImage(@PathVariable UUID id) {
        var result = categoryService.deleteImage(id);
        deleteOldImageIfPresent(result.previousFileId());
        return result.category();
    }

    private void deleteOldImageIfPresent(String fileId) {
        if (fileId == null) {
            return;
        }
        try {
            imageKitService.delete(fileId);
        } catch (ImageUploadException ex) {
            log.warn("Failed to delete superseded/removed ImageKit asset {}", fileId, ex);
        }
    }
}
