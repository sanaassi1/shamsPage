package com.shamsprinting.product.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ProductUpsertRequest {
    @NotNull
    private UUID categoryId;

    @NotBlank
    @Size(max = 200)
    private String nameAr;

    @NotBlank
    @Size(max = 200)
    private String nameEn;

    private String descriptionAr;

    private String descriptionEn;
}
