package com.shamsprinting.settings;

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
class WhyChooseUsItemRepositoryTest {

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @Autowired
    private WhyChooseUsItemRepository whyChooseUsItemRepository;

    @Test
    void findAllByOrderByDisplayOrderAsc_returnsItemsInOrder() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).build();
        entityManager.persist(settings);

        whyChooseUsItemRepository.save(item(2, "SPEED", "Speed"));
        whyChooseUsItemRepository.save(item(1, "QUALITY", "Quality"));

        var result = whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc();

        assertThat(result).extracting(WhyChooseUsItem::getTitleEn).containsExactly("Quality", "Speed");
    }

    private WhyChooseUsItem item(int order, String iconKey, String titleEn) {
        return WhyChooseUsItem.builder()
                .settingId((short) 1)
                .iconKey(IconKey.valueOf(iconKey))
                .titleAr("عنوان")
                .titleEn(titleEn)
                .displayOrder(order)
                .build();
    }
}
