package com.shamsprinting.settings.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class SiteSettingsUpdateRequest {
    private String heroHeadlineAr;
    private String heroHeadlineEn;
    private String heroSubtitleAr;
    private String heroSubtitleEn;
    private String heroCtaAr;
    private String heroCtaEn;

    private String aboutTextAr;
    private String aboutTextEn;

    private String whyTitleAr;
    private String whyTitleEn;

    @Size(min = 4, max = 4)
    private List<@Valid WhyChooseUsItemUpdate> whyChooseUsItems;

    private String footerTextAr;
    private String footerTextEn;

    @Pattern(regexp = "^[+0-9 ()-]{6,20}$", message = "Invalid phone number format")
    private String phone;

    @Pattern(regexp = "^[+0-9 ()-]{6,20}$", message = "Invalid WhatsApp number format")
    private String whatsappNumber;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    private String instagramUrl;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    private String facebookUrl;

    private String addressAr;
    private String addressEn;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    private String googleMapsUrl;
}
