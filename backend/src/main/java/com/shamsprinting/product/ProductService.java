package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.image.ImageKitService;
import com.shamsprinting.image.ImageValidation;
import com.shamsprinting.image.dto.ImageKitUploadResult;
import com.shamsprinting.product.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductImageRepository productImageRepository;
    private final ImageKitService imageKitService;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository,
                           ProductImageRepository productImageRepository, ImageKitService imageKitService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.productImageRepository = productImageRepository;
        this.imageKitService = imageKitService;
    }

    @Transactional(readOnly = true)
    public List<ProductPublicSummaryDto> listFeaturedPublic() {
        return productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc().stream()
                .map(p -> ProductMapper.toPublicSummary(p, mainImageUrlOrNull(p.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductPublicSummaryDto> listByCategoryPublic(UUID categoryId) {
        categoryRepository.findByIdAndIsActiveTrue(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        return productRepository.findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(categoryId).stream()
                .map(p -> ProductMapper.toPublicSummary(p, mainImageUrlOrNull(p.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductPublicDetailDto getPublic(UUID id) {
        Product product = productRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        List<String> imageUrls = productImageRepository.findByProductIdOrderByDisplayOrderAsc(id).stream()
                .map(ProductImage::getImageUrl)
                .toList();
        return ProductMapper.toPublicDetail(product, imageUrls);
    }

    @Transactional(readOnly = true)
    public List<ProductAdminDto> listAdmin() {
        return productRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(p -> ProductMapper.toAdminDto(p, toImageDtos(p.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductAdminDto getAdmin(UUID id) {
        Product product = findOrThrow(id);
        return ProductMapper.toAdminDto(product, toImageDtos(id));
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
        return ProductMapper.toAdminDto(productRepository.save(product), toImageDtos(id));
    }

    @Transactional
    public ProductAdminDto setStatus(UUID id, boolean isActive) {
        Product product = findOrThrow(id);
        product.setActive(isActive);
        return ProductMapper.toAdminDto(productRepository.save(product), toImageDtos(id));
    }

    @Transactional
    public ProductAdminDto setFeatured(UUID id, boolean isFeatured) {
        Product product = findOrThrow(id);
        product.setFeatured(isFeatured);
        return ProductMapper.toAdminDto(productRepository.save(product), toImageDtos(id));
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
    public List<String> delete(UUID id) {
        Product product = findOrThrow(id);
        List<String> fileIds = productImageRepository.findByProductIdOrderByDisplayOrderAsc(id).stream()
                .map(ProductImage::getImagekitFileId)
                .toList();
        productRepository.deleteById(product.getId());
        return fileIds;
    }

    @Transactional
    public List<ProductImageDto> uploadImages(UUID productId, List<MultipartFile> files) {
        Product product = findOrThrow(productId);
        files.forEach(ImageValidation::validate);
        boolean hasMainAlready = productImageRepository.findFirstByProductIdAndIsMainTrueOrderByDisplayOrderAsc(productId).isPresent();
        int nextOrder = productImageRepository.findTopByProductIdOrderByDisplayOrderDesc(productId)
                .map(i -> i.getDisplayOrder() + 1)
                .orElse(0);
        for (MultipartFile file : files) {
            ImageKitUploadResult uploaded = imageKitService.upload(file, "products/" + productId);
            boolean makeMain = !hasMainAlready;
            ProductImage image = ProductImage.builder()
                    .product(product)
                    .imageUrl(uploaded.url())
                    .imagekitFileId(uploaded.fileId())
                    .isMain(makeMain)
                    .displayOrder(nextOrder++)
                    .build();
            productImageRepository.save(image);
            if (makeMain) {
                hasMainAlready = true;
            }
        }
        return toImageDtos(productId);
    }

    @Transactional
    public List<ProductImageDto> setMainImage(UUID productId, UUID imageId) {
        productImageRepository.findByIdAndProductId(imageId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + imageId));
        List<ProductImage> images = productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId);
        for (ProductImage image : images) {
            image.setMain(image.getId().equals(imageId));
        }
        productImageRepository.saveAll(images);
        return toImageDtos(productId);
    }

    @Transactional
    public List<ProductImageDto> reorderImages(UUID productId, List<ReorderItem> items) {
        for (ReorderItem item : items) {
            ProductImage image = productImageRepository.findByIdAndProductId(item.getId(), productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + item.getId()));
            image.setDisplayOrder(item.getDisplayOrder());
            productImageRepository.save(image);
        }
        return toImageDtos(productId);
    }

    @Transactional
    public ProductImageDeleteResult deleteImageRecord(UUID productId, UUID imageId) {
        ProductImage image = productImageRepository.findByIdAndProductId(imageId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + imageId));
        String fileId = image.getImagekitFileId();
        boolean wasMain = image.isMain();
        productImageRepository.delete(image);
        List<ProductImage> remaining = productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId);
        if (wasMain && !remaining.isEmpty()) {
            ProductImage newMain = remaining.get(0);
            newMain.setMain(true);
            productImageRepository.save(newMain);
        }
        List<ProductImageDto> images = remaining.stream().map(ProductMapper::toImageDto).toList();
        return new ProductImageDeleteResult(fileId, images);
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

    private List<ProductImageDto> toImageDtos(UUID productId) {
        return productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId).stream()
                .map(ProductMapper::toImageDto)
                .toList();
    }

    private String mainImageUrlOrNull(UUID productId) {
        return productImageRepository.findFirstByProductIdAndIsMainTrueOrderByDisplayOrderAsc(productId)
                .map(ProductImage::getImageUrl)
                .orElse(null);
    }
}
