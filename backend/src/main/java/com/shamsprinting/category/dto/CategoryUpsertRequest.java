package com.shamsprinting.category.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryUpsertRequest {
    @NotBlank
    @Size(max = 200)
    private String nameAr;

    @NotBlank
    @Size(max = 200)
    private String nameEn;

    private String descriptionAr;

    private String descriptionEn;
}
