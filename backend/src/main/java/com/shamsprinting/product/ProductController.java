package com.shamsprinting.product;

import com.shamsprinting.product.dto.ProductPublicDetailDto;
import com.shamsprinting.product.dto.ProductPublicSummaryDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/api/products/featured")
    public List<ProductPublicSummaryDto> featured() {
        return productService.listFeaturedPublic();
    }

    @GetMapping("/api/categories/{categoryId}/products")
    public List<ProductPublicSummaryDto> byCategory(@PathVariable UUID categoryId) {
        return productService.listByCategoryPublic(categoryId);
    }

    @GetMapping("/api/products/{id}")
    public ProductPublicDetailDto getById(@PathVariable UUID id) {
        return productService.getPublic(id);
    }
}
