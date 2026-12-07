package com.shamsprinting.product.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ProductUpsertRequest {
    @NotNull
    private UUID categoryId;

    @NotBlank
    private String nameAr;

    @NotBlank
    private String nameEn;

    private String descriptionAr;

    private String descriptionEn;
}
