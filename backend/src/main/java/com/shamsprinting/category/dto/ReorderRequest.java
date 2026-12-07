package com.shamsprinting.category.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@EqualsAndHashCode
public class ReorderRequest {
    @NotEmpty
    private List<@Valid ReorderItem> items;
}
