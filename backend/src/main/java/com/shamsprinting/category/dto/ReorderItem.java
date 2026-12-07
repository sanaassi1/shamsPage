package com.shamsprinting.category.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ReorderItem {
    @NotNull
    private UUID id;

    @Min(0)
    private int displayOrder;
}
