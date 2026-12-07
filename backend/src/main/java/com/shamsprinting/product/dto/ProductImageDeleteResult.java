package com.shamsprinting.product.dto;

import java.util.List;

public record ProductImageDeleteResult(String imagekitFileId, List<ProductImageDto> images) {
}
