package com.shamsprinting.category.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@EqualsAndHashCode
public class ReorderItem {
    @NotNull
    private UUID id;

    @Min(0)
    private int displayOrder;
}
