package com.shamsprinting.product;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.product.dto.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminProductController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AdminProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProductService productService;

    @MockBean
    private com.shamsprinting.image.ImageKitService imageKitService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void create_withUnknownCategory_returns400() throws Exception {
        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setNameAr("منتج");
        request.setNameEn("Product");
        when(productService.create(any())).thenThrow(new IllegalArgumentException("bad categoryId"));

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void setFeatured_returnsUpdatedProduct() throws Exception {
        UUID id = UUID.randomUUID();
        ProductAdminDto response = new ProductAdminDto(
                id, UUID.randomUUID(), "Cat", "منتج", "Product", null, null, true, true, 0, Instant.now(), Instant.now(), List.of());
        when(productService.setFeatured(eq(id), eq(true))).thenReturn(response);

        FeaturedUpdateRequest request = new FeaturedUpdateRequest();
        request.setIsFeatured(true);

        mockMvc.perform(patch("/api/admin/products/" + id + "/featured")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(true));
    }

    @Test
    void uploadImages_delegatesToService() throws Exception {
        UUID productId = UUID.randomUUID();
        when(productService.uploadImages(eq(productId), any()))
                .thenReturn(List.of(new ProductImageDto(UUID.randomUUID(), "https://ik.imagekit.io/demo/a.jpg", true, 0)));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "files", "a.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/products/" + productId + "/images").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isMain").value(true));
    }

    @Test
    void deleteImage_callsServiceThenImageKitDelete() throws Exception {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        when(productService.deleteImageRecord(productId, imageId))
                .thenReturn(new ProductImageDeleteResult("file-123", List.of()));

        mockMvc.perform(delete("/api/admin/products/" + productId + "/images/" + imageId))
                .andExpect(status().isOk());

        verify(imageKitService).delete("file-123");
    }

    @Test
    void deleteImage_stillReturns200WhenImageKitDeleteFails() throws Exception {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        when(productService.deleteImageRecord(productId, imageId))
                .thenReturn(new ProductImageDeleteResult("file-456", List.of()));
        doThrow(new com.shamsprinting.common.ImageUploadException("boom", new RuntimeException()))
                .when(imageKitService).delete("file-456");

        mockMvc.perform(delete("/api/admin/products/" + productId + "/images/" + imageId))
                .andExpect(status().isOk());
    }
}
