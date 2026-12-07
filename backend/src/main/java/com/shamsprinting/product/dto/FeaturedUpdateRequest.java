package com.shamsprinting.product.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FeaturedUpdateRequest {
    @NotNull
    private Boolean isFeatured;
}
