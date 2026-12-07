package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.*;

import java.util.List;

public final class SiteSettingsMapper {

    private SiteSettingsMapper() {
    }

    public static WhyChooseUsItemDto toDto(WhyChooseUsItem item) {
        return new WhyChooseUsItemDto(
                item.getId(), item.getIconKey(), item.getTitleAr(), item.getTitleEn(),
                item.getDescriptionAr(), item.getDescriptionEn(), item.getDisplayOrder());
    }

    public static SiteSettingsPublicDto toPublicDto(WebsiteSettings s, List<WhyChooseUsItem> items) {
        List<WhyChooseUsItemDto> itemDtos = items.stream().map(SiteSettingsMapper::toDto).toList();
        return new SiteSettingsPublicDto(
                s.getHeroHeadlineAr(), s.getHeroHeadlineEn(),
                s.getHeroSubtitleAr(), s.getHeroSubtitleEn(),
                s.getHeroCtaAr(), s.getHeroCtaEn(),
                s.getHeroImageUrl(),
                s.getAboutTextAr(), s.getAboutTextEn(), s.getAboutImageUrl(),
                s.getWhyTitleAr(), s.getWhyTitleEn(),
                itemDtos,
                s.getFooterTextAr(), s.getFooterTextEn(),
                s.getPhone(), s.getWhatsappNumber(), s.getInstagramUrl(), s.getFacebookUrl(),
                s.getAddressAr(), s.getAddressEn(), s.getGoogleMapsUrl());
    }

    public static SiteSettingsAdminDto toAdminDto(WebsiteSettings s, List<WhyChooseUsItem> items) {
        List<WhyChooseUsItemDto> itemDtos = items.stream().map(SiteSettingsMapper::toDto).toList();
        return new SiteSettingsAdminDto(
                s.getHeroHeadlineAr(), s.getHeroHeadlineEn(),
                s.getHeroSubtitleAr(), s.getHeroSubtitleEn(),
                s.getHeroCtaAr(), s.getHeroCtaEn(),
                s.getHeroImageUrl(),
                s.getAboutTextAr(), s.getAboutTextEn(), s.getAboutImageUrl(),
                s.getWhyTitleAr(), s.getWhyTitleEn(),
                itemDtos,
                s.getFooterTextAr(), s.getFooterTextEn(),
                s.getPhone(), s.getWhatsappNumber(), s.getInstagramUrl(), s.getFacebookUrl(),
                s.getAddressAr(), s.getAddressEn(), s.getGoogleMapsUrl(),
                s.getUpdatedAt());
    }
}
