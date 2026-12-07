package com.shamsprinting.settings.dto;

import java.util.List;

public record SiteSettingsPublicDto(
        String heroHeadlineAr, String heroHeadlineEn,
        String heroSubtitleAr, String heroSubtitleEn,
        String heroCtaAr, String heroCtaEn,
        String heroImageUrl,
        String aboutTextAr, String aboutTextEn, String aboutImageUrl,
        String whyTitleAr, String whyTitleEn,
        List<WhyChooseUsItemDto> whyChooseUsItems,
        String footerTextAr, String footerTextEn,
        String phone, String whatsappNumber, String instagramUrl, String facebookUrl,
        String addressAr, String addressEn, String googleMapsUrl) {
}
