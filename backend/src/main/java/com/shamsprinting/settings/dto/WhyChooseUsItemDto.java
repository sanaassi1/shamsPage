package com.shamsprinting.settings.dto;

import com.shamsprinting.settings.IconKey;

import java.util.UUID;

public record WhyChooseUsItemDto(
        UUID id, IconKey iconKey, String titleAr, String titleEn,
        String descriptionAr, String descriptionEn, int displayOrder) {
}
