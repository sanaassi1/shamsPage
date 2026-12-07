package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SiteSettingsService {

    private static final short SETTINGS_ID = 1;

    private final WebsiteSettingsRepository websiteSettingsRepository;
    private final WhyChooseUsItemRepository whyChooseUsItemRepository;

    public SiteSettingsService(
            WebsiteSettingsRepository websiteSettingsRepository,
            WhyChooseUsItemRepository whyChooseUsItemRepository) {
        this.websiteSettingsRepository = websiteSettingsRepository;
        this.whyChooseUsItemRepository = whyChooseUsItemRepository;
    }

    public SiteSettingsPublicDto getPublic() {
        WebsiteSettings settings = loadSettings();
        return SiteSettingsMapper.toPublicDto(settings, whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc());
    }

    public SiteSettingsAdminDto getAdmin() {
        WebsiteSettings settings = loadSettings();
        return SiteSettingsMapper.toAdminDto(settings, whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc());
    }

    @Transactional
    public SiteSettingsAdminDto update(SiteSettingsUpdateRequest request) {
        WebsiteSettings settings = loadSettings();
        settings.setHeroHeadlineAr(request.getHeroHeadlineAr());
        settings.setHeroHeadlineEn(request.getHeroHeadlineEn());
        settings.setHeroSubtitleAr(request.getHeroSubtitleAr());
        settings.setHeroSubtitleEn(request.getHeroSubtitleEn());
        settings.setHeroCtaAr(request.getHeroCtaAr());
        settings.setHeroCtaEn(request.getHeroCtaEn());
        settings.setAboutTextAr(request.getAboutTextAr());
        settings.setAboutTextEn(request.getAboutTextEn());
        settings.setWhyTitleAr(request.getWhyTitleAr());
        settings.setWhyTitleEn(request.getWhyTitleEn());
        settings.setFooterTextAr(request.getFooterTextAr());
        settings.setFooterTextEn(request.getFooterTextEn());
        settings.setPhone(request.getPhone());
        settings.setWhatsappNumber(request.getWhatsappNumber());
        settings.setInstagramUrl(request.getInstagramUrl());
        settings.setFacebookUrl(request.getFacebookUrl());
        settings.setAddressAr(request.getAddressAr());
        settings.setAddressEn(request.getAddressEn());
        settings.setGoogleMapsUrl(request.getGoogleMapsUrl());
        websiteSettingsRepository.save(settings);

        if (request.getWhyChooseUsItems() != null) {
            for (WhyChooseUsItemUpdate update : request.getWhyChooseUsItems()) {
                WhyChooseUsItem item = whyChooseUsItemRepository.findById(update.getId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Unknown Why Choose Us item id: " + update.getId()));
                item.setIconKey(update.getIconKey());
                item.setTitleAr(update.getTitleAr());
                item.setTitleEn(update.getTitleEn());
                item.setDescriptionAr(update.getDescriptionAr());
                item.setDescriptionEn(update.getDescriptionEn());
                item.setDisplayOrder(update.getDisplayOrder());
                whyChooseUsItemRepository.save(item);
            }
        }

        List<WhyChooseUsItem> items = whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc();
        return SiteSettingsMapper.toAdminDto(settings, items);
    }

    private WebsiteSettings loadSettings() {
        return websiteSettingsRepository.findById(SETTINGS_ID)
                .orElseThrow(() -> new IllegalStateException(
                        "website_settings row is missing — migration V4 should have seeded it"));
    }
}
