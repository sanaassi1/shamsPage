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
class ProductRepositoryTest {

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @Autowired
    private ProductRepository productRepository;

    @Test
    void existsByCategoryId_reflectsAssignedProducts() {
        Category category = persistCategory();
        assertThat(productRepository.existsByCategoryId(category.getId())).isFalse();

        Product product = Product.builder()
                .category(category)
                .nameAr("منتج")
                .nameEn("Product")
                .isActive(true)
                .isFeatured(false)
                .displayOrder(0)
                .build();
        productRepository.save(product);

        assertThat(productRepository.existsByCategoryId(category.getId())).isTrue();
    }

    @Test
    void findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc_filtersCorrectly() {
        Category category = persistCategory();
        productRepository.save(featuredProduct(category, "B", 2, true, true));
        productRepository.save(featuredProduct(category, "A", 1, true, true));
        productRepository.save(featuredProduct(category, "InactiveFeatured", 0, false, true));
        productRepository.save(featuredProduct(category, "NotFeatured", 0, true, false));

        var result = productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();

        assertThat(result).extracting(Product::getNameEn).containsExactly("A", "B");
    }

    private Category persistCategory() {
        Category category = Category.builder()
                .nameAr("فئة")
                .nameEn("Category")
                .isActive(true)
                .displayOrder(0)
                .build();
        entityManager.persist(category);
        entityManager.flush();
        return category;
    }

    private Product featuredProduct(Category category, String nameEn, int order, boolean active, boolean featured) {
        return Product.builder()
                .category(category)
                .nameAr("منتج")
                .nameEn(nameEn)
                .isActive(active)
                .isFeatured(featured)
                .displayOrder(order)
                .build();
    }
}
