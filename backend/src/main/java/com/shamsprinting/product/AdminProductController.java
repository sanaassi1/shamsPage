package com.shamsprinting.product;

import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.ImageKitService;
import com.shamsprinting.product.dto.*;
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
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private static final Logger log = LoggerFactory.getLogger(AdminProductController.class);

    private final ProductService productService;
    private final ImageKitService imageKitService;

    public AdminProductController(ProductService productService, ImageKitService imageKitService) {
        this.productService = productService;
        this.imageKitService = imageKitService;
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
        List<String> fileIds = productService.delete(id);
        for (String fileId : fileIds) {
            try {
                imageKitService.delete(fileId);
            } catch (ImageUploadException ex) {
                log.warn("Failed to delete orphaned ImageKit asset {} for deleted product {}", fileId, id, ex);
            }
        }
    }

    @PostMapping(value = "/{productId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<ProductImageDto> uploadImages(@PathVariable UUID productId,
                                               @RequestParam("files") List<MultipartFile> files) {
        return productService.uploadImages(productId, files);
    }

    @PatchMapping("/{productId}/images/{imageId}/main")
    public List<ProductImageDto> setMainImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        return productService.setMainImage(productId, imageId);
    }

    @PatchMapping("/{productId}/images/reorder")
    public List<ProductImageDto> reorderImages(@PathVariable UUID productId,
                                                @Valid @RequestBody ReorderRequest request) {
        return productService.reorderImages(productId, request.getItems());
    }

    @DeleteMapping("/{productId}/images/{imageId}")
    public List<ProductImageDto> deleteImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        ProductImageDeleteResult result = productService.deleteImageRecord(productId, imageId);
        try {
            imageKitService.delete(result.imagekitFileId());
        } catch (ImageUploadException ex) {
            log.warn("Failed to delete orphaned ImageKit asset {} for product {} after DB deletion succeeded",
                    result.imagekitFileId(), productId, ex);
        }
        return result.images();
    }
}
