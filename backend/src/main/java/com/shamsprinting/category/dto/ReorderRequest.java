package com.shamsprinting.category.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ReorderRequest {
    @NotEmpty
    private List<@Valid ReorderItem> items;
}
