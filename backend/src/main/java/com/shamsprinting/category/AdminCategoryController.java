package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {

    private final CategoryService categoryService;

    public AdminCategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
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
        categoryService.delete(id);
    }
}
