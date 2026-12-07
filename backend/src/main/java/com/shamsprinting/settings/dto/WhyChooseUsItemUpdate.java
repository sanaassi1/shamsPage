package com.shamsprinting.settings.dto;

import com.shamsprinting.settings.IconKey;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class WhyChooseUsItemUpdate {
    @NotNull
    private UUID id;

    @NotNull
    private IconKey iconKey;

    @NotBlank
    @Size(max = 200)
    private String titleAr;

    @NotBlank
    @Size(max = 200)
    private String titleEn;

    private String descriptionAr;

    private String descriptionEn;

    @Min(0)
    private int displayOrder;
}
