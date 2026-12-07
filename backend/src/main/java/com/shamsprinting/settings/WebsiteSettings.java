package com.shamsprinting.settings;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "website_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WebsiteSettings {

    @Id
    private Short id;

    @Column(name = "hero_headline_ar", length = 300)
    private String heroHeadlineAr;
    @Column(name = "hero_headline_en", length = 300)
    private String heroHeadlineEn;
    @Column(name = "hero_subtitle_ar", length = 500)
    private String heroSubtitleAr;
    @Column(name = "hero_subtitle_en", length = 500)
    private String heroSubtitleEn;
    @Column(name = "hero_cta_ar", length = 100)
    private String heroCtaAr;
    @Column(name = "hero_cta_en", length = 100)
    private String heroCtaEn;
    @Column(name = "hero_image_url", length = 500)
    private String heroImageUrl;
    @Column(name = "hero_image_public_id", length = 255)
    private String heroImagePublicId;

    @Column(name = "about_text_ar", columnDefinition = "TEXT")
    private String aboutTextAr;
    @Column(name = "about_text_en", columnDefinition = "TEXT")
    private String aboutTextEn;
    @Column(name = "about_image_url", length = 500)
    private String aboutImageUrl;
    @Column(name = "about_image_public_id", length = 255)
    private String aboutImagePublicId;

    @Column(name = "why_title_ar", length = 300)
    private String whyTitleAr;
    @Column(name = "why_title_en", length = 300)
    private String whyTitleEn;

    @Column(name = "footer_text_ar", length = 500)
    private String footerTextAr;
    @Column(name = "footer_text_en", length = 500)
    private String footerTextEn;

    @Column(length = 50)
    private String phone;
    @Column(name = "whatsapp_number", length = 50)
    private String whatsappNumber;
    @Column(name = "instagram_url", length = 300)
    private String instagramUrl;
    @Column(name = "facebook_url", length = 300)
    private String facebookUrl;
    @Column(name = "address_ar", length = 500)
    private String addressAr;
    @Column(name = "address_en", length = 500)
    private String addressEn;
    @Column(name = "google_maps_url", length = 500)
    private String googleMapsUrl;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void onSave() {
        updatedAt = Instant.now();
    }
}
