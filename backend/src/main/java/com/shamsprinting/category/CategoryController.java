package com.shamsprinting.category;

import com.shamsprinting.category.dto.CategoryPublicDto;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryPublicDto> list() {
        return categoryService.listPublic();
    }

    @GetMapping("/{id}")
    public CategoryPublicDto getById(@PathVariable UUID id) {
        return categoryService.getPublic(id);
    }
}
