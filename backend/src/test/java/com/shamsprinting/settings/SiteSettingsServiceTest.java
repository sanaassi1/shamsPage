package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SiteSettingsServiceTest {

    @Mock
    private WebsiteSettingsRepository websiteSettingsRepository;

    @Mock
    private WhyChooseUsItemRepository whyChooseUsItemRepository;

    @Mock
    private com.shamsprinting.image.ImageKitService imageKitService;

    private SiteSettingsService service;

    @BeforeEach
    void setUp() {
        service = new SiteSettingsService(websiteSettingsRepository, whyChooseUsItemRepository, imageKitService);
    }

    @Test
    void update_appliesContactFieldsAndSavesWhyChooseUsItems() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));
        when(websiteSettingsRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        UUID itemId = UUID.randomUUID();
        WhyChooseUsItem existingItem = WhyChooseUsItem.builder()
                .id(itemId).settingId((short) 1).iconKey(IconKey.QUALITY)
                .titleAr("أ").titleEn("A").displayOrder(0).build();
        when(whyChooseUsItemRepository.findById(itemId)).thenReturn(Optional.of(existingItem));
        when(whyChooseUsItemRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of(existingItem));

        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        request.setPhone("+962790000000");
        WhyChooseUsItemUpdate itemUpdate = new WhyChooseUsItemUpdate();
        itemUpdate.setId(itemId);
        itemUpdate.setIconKey(IconKey.SPEED);
        itemUpdate.setTitleAr("سرعة");
        itemUpdate.setTitleEn("Speed");
        itemUpdate.setDisplayOrder(1);
        request.setWhyChooseUsItems(List.of(itemUpdate));

        SiteSettingsAdminDto result = service.update(request);

        assertThat(result.phone()).isEqualTo("+962790000000");
        assertThat(existingItem.getIconKey()).isEqualTo(IconKey.SPEED);
        assertThat(existingItem.getTitleEn()).isEqualTo("Speed");
    }

    @Test
    void update_withUnknownWhyChooseUsItemId_throwsIllegalArgument() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));

        UUID unknownId = UUID.randomUUID();
        when(whyChooseUsItemRepository.findById(unknownId)).thenReturn(Optional.empty());

        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        WhyChooseUsItemUpdate itemUpdate = new WhyChooseUsItemUpdate();
        itemUpdate.setId(unknownId);
        itemUpdate.setIconKey(IconKey.SPEED);
        itemUpdate.setTitleAr("سرعة");
        itemUpdate.setTitleEn("Speed");
        itemUpdate.setDisplayOrder(1);
        request.setWhyChooseUsItems(List.of(itemUpdate));

        assertThatThrownBy(() -> service.update(request)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void uploadHeroImage_savesNewImageAndReturnsPreviousFileId() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).heroImagePublicId("old-hero-file").build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));
        when(websiteSettingsRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of());
        when(imageKitService.upload(any(), eq("settings")))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/hero.jpg", "new-hero-file"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "hero.jpg", "image/jpeg", new byte[]{1});

        var result = service.uploadHeroImage(file);

        assertThat(result.settings().heroImageUrl()).isEqualTo("https://ik.imagekit.io/demo/hero.jpg");
        assertThat(result.previousFileId()).isEqualTo("old-hero-file");
    }

    @Test
    void uploadAboutImage_savesNewImageAndReturnsPreviousFileId() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).aboutImagePublicId("old-about-file").build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));
        when(websiteSettingsRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of());
        when(imageKitService.upload(any(), eq("settings")))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/about.jpg", "new-about-file"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "about.jpg", "image/jpeg", new byte[]{1});

        var result = service.uploadAboutImage(file);

        assertThat(result.settings().aboutImageUrl()).isEqualTo("https://ik.imagekit.io/demo/about.jpg");
        assertThat(result.previousFileId()).isEqualTo("old-about-file");
    }
}
