package com.shamsprinting.category;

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
class CategoryRepositoryTest {

    @Autowired
    private CategoryRepository categoryRepository;

    @Test
    void findByIsActiveTrueOrderByDisplayOrderAsc_returnsOnlyActiveInOrder() {
        categoryRepository.save(activeCategory("Second", 2));
        categoryRepository.save(activeCategory("First", 1));
        Category inactive = activeCategory("Hidden", 0);
        inactive.setActive(false);
        categoryRepository.save(inactive);

        var result = categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc();

        assertThat(result).extracting(Category::getNameEn).containsExactly("First", "Second");
    }

    private Category activeCategory(String nameEn, int displayOrder) {
        return Category.builder()
                .nameAr("فئة")
                .nameEn(nameEn)
                .isActive(true)
                .displayOrder(displayOrder)
                .build();
    }
}
