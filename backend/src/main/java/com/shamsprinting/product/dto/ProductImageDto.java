package com.shamsprinting.product.dto;

import java.util.UUID;

public record ProductImageDto(UUID id, String imageUrl, boolean isMain, int displayOrder) {
}
