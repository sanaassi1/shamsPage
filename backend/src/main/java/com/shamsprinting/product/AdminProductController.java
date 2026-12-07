package com.shamsprinting.product;

import com.shamsprinting.product.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private final ProductService productService;

    public AdminProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<ProductAdminDto> list() {
        return productService.listAdmin();
    }

    @GetMapping("/{id}")
    public ProductAdminDto getById(@PathVariable UUID id) {
        return productService.getAdmin(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductAdminDto create(@Valid @RequestBody ProductUpsertRequest request) {
        return productService.create(request);
    }

    @PutMapping("/{id}")
    public ProductAdminDto update(@PathVariable UUID id, @Valid @RequestBody ProductUpsertRequest request) {
        return productService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public ProductAdminDto setStatus(@PathVariable UUID id, @Valid @RequestBody StatusUpdateRequest request) {
        return productService.setStatus(id, request.getIsActive());
    }

    @PatchMapping("/{id}/featured")
    public ProductAdminDto setFeatured(@PathVariable UUID id, @Valid @RequestBody FeaturedUpdateRequest request) {
        return productService.setFeatured(id, request.getIsFeatured());
    }

    @PatchMapping("/reorder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ReorderRequest request) {
        productService.reorder(request.getItems());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        productService.delete(id);
    }
}
