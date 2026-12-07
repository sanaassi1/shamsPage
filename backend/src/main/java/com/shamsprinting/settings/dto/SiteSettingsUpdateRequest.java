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
    @Size(max = 300)
    private String heroHeadlineAr;
    @Size(max = 300)
    private String heroHeadlineEn;
    @Size(max = 500)
    private String heroSubtitleAr;
    @Size(max = 500)
    private String heroSubtitleEn;
    @Size(max = 100)
    private String heroCtaAr;
    @Size(max = 100)
    private String heroCtaEn;

    private String aboutTextAr;
    private String aboutTextEn;

    @Size(max = 300)
    private String whyTitleAr;
    @Size(max = 300)
    private String whyTitleEn;

    @Size(min = 4, max = 4)
    private List<@Valid WhyChooseUsItemUpdate> whyChooseUsItems;

    @Size(max = 500)
    private String footerTextAr;
    @Size(max = 500)
    private String footerTextEn;

    @Pattern(regexp = "^[+0-9 ()-]{6,20}$", message = "Invalid phone number format")
    private String phone;

    @Pattern(regexp = "^[+0-9 ()-]{6,20}$", message = "Invalid WhatsApp number format")
    private String whatsappNumber;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    @Size(max = 300)
    private String instagramUrl;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    @Size(max = 300)
    private String facebookUrl;

    @Size(max = 500)
    private String addressAr;
    @Size(max = 500)
    private String addressEn;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    @Size(max = 500)
    private String googleMapsUrl;
}
