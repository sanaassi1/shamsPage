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

    @Test
    void update_returnsUpdatedProduct() throws Exception {
        UUID id = UUID.randomUUID();
        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setNameAr("منتج محدث");
        request.setNameEn("Updated Product");
        ProductAdminDto response = new ProductAdminDto(
                id, request.getCategoryId(), "Cat", "منتج محدث", "Updated Product", null, null,
                false, true, 0, Instant.now(), Instant.now(), List.of());
        when(productService.update(eq(id), any())).thenReturn(response);

        mockMvc.perform(put("/api/admin/products/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nameEn").value("Updated Product"));
    }

    @Test
    void setStatus_returnsUpdatedProduct() throws Exception {
        UUID id = UUID.randomUUID();
        ProductAdminDto response = new ProductAdminDto(
                id, UUID.randomUUID(), "Cat", "منتج", "Product", null, null, false, false, 0, Instant.now(), Instant.now(), List.of());
        when(productService.setStatus(eq(id), eq(false))).thenReturn(response);

        StatusUpdateRequest request = new StatusUpdateRequest();
        request.setIsActive(false);

        mockMvc.perform(patch("/api/admin/products/" + id + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isActive").value(false));
    }

    @Test
    @SuppressWarnings("unchecked")
    void reorder_withValidPayload_returns204() throws Exception {
        ReorderRequest request = new ReorderRequest();
        UUID testId = UUID.randomUUID();
        ReorderItem item = new ReorderItem();
        item.setId(testId);
        item.setDisplayOrder(1);
        request.setItems(List.of(item));

        mockMvc.perform(patch("/api/admin/products/reorder")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNoContent());

        var captor = org.mockito.ArgumentCaptor.forClass(List.class);
        verify(productService).reorder(captor.capture());
        List<ReorderItem> captured = captor.getValue();
        org.junit.jupiter.api.Assertions.assertEquals(1, captured.size());
        org.junit.jupiter.api.Assertions.assertEquals(testId, captured.get(0).getId());
        org.junit.jupiter.api.Assertions.assertEquals(1, captured.get(0).getDisplayOrder());
    }

    @Test
    void delete_callsServiceThenCleansUpEveryReturnedImagekitFile() throws Exception {
        UUID id = UUID.randomUUID();
        when(productService.delete(id)).thenReturn(List.of("file-a", "file-b"));

        mockMvc.perform(delete("/api/admin/products/" + id))
                .andExpect(status().isNoContent());

        verify(imageKitService).delete("file-a");
        verify(imageKitService).delete("file-b");
    }

    @Test
    void delete_stillReturnsNoContentWhenImageKitDeleteFails() throws Exception {
        UUID id = UUID.randomUUID();
        when(productService.delete(id)).thenReturn(List.of("file-a"));
        doThrow(new com.shamsprinting.common.ImageUploadException("boom", new RuntimeException()))
                .when(imageKitService).delete("file-a");

        mockMvc.perform(delete("/api/admin/products/" + id))
                .andExpect(status().isNoContent());
    }
}
