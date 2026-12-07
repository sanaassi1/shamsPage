package com.shamsprinting.settings;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "why_choose_us_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WhyChooseUsItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "setting_id", nullable = false)
    private short settingId;

    @Enumerated(EnumType.STRING)
    @Column(name = "icon_key", nullable = false, length = 50)
    private IconKey iconKey;

    @Column(name = "title_ar", nullable = false, length = 200)
    private String titleAr;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "description_ar", columnDefinition = "TEXT")
    private String descriptionAr;

    @Column(name = "description_en", columnDefinition = "TEXT")
    private String descriptionEn;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;
}
