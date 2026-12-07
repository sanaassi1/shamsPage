package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.ANY)
@TestPropertySource(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class ProductImageRepositoryTest {

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @Autowired
    private ProductImageRepository productImageRepository;

    @Test
    void findByProductIdOrderByDisplayOrderAsc_returnsInOrder() {
        Product product = persistProduct();

        productImageRepository.save(image(product, 2, false));
        productImageRepository.save(image(product, 0, true));
        productImageRepository.save(image(product, 1, false));

        var result = productImageRepository.findByProductIdOrderByDisplayOrderAsc(product.getId());

        assertThat(result).extracting(ProductImage::getDisplayOrder).containsExactly(0, 1, 2);
    }

    @Test
    void existsByProductId_reflectsPersistedImages() {
        Product product = persistProduct();
        assertThat(productImageRepository.existsByProductId(product.getId())).isFalse();

        productImageRepository.save(image(product, 0, true));

        assertThat(productImageRepository.existsByProductId(product.getId())).isTrue();
    }

    @Test
    void findByIdAndProductId_onlyMatchesOwningProduct() {
        Product productA = persistProduct();
        Product productB = persistProduct();
        ProductImage saved = productImageRepository.save(image(productA, 0, true));

        assertThat(productImageRepository.findByIdAndProductId(saved.getId(), productA.getId())).isPresent();
        assertThat(productImageRepository.findByIdAndProductId(saved.getId(), productB.getId())).isEmpty();
    }

    private Product persistProduct() {
        Category category = Category.builder().nameAr("فئة").nameEn("Category").isActive(true).displayOrder(0).build();
        entityManager.persist(category);
        Product product = Product.builder()
                .category(category).nameAr("منتج").nameEn("Product")
                .isActive(true).isFeatured(false).displayOrder(0).build();
        entityManager.persist(product);
        entityManager.flush();
        return product;
    }

    private ProductImage image(Product product, int order, boolean main) {
        return ProductImage.builder()
                .product(product)
                .imageUrl("https://ik.imagekit.io/demo/test-" + order + ".jpg")
                .imagekitFileId("file-" + order)
                .isMain(main)
                .displayOrder(order)
                .build();
    }
}
