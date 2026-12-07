package com.shamsprinting.category.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryUpsertRequest {
    @NotBlank
    private String nameAr;

    @NotBlank
    private String nameEn;

    private String descriptionAr;

    private String descriptionEn;
}
