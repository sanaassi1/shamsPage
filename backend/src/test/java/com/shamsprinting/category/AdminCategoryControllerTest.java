package com.shamsprinting.category;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ConflictException;
import com.shamsprinting.common.GlobalExceptionHandler;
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

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentCaptor.forClass;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminCategoryController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AdminCategoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CategoryService categoryService;

    @MockBean
    private com.shamsprinting.image.ImageKitService imageKitService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void create_withValidPayload_returns201() throws Exception {
        CategoryUpsertRequest request = new CategoryUpsertRequest();
        request.setNameAr("فئة");
        request.setNameEn("Category");
        CategoryAdminDto response = new CategoryAdminDto(
                UUID.randomUUID(), "فئة", "Category", null, null, null, true, 0, Instant.now(), Instant.now());
        when(categoryService.create(any())).thenReturn(response);

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nameEn").value("Category"));
    }

    @Test
    void create_withBlankName_returns400() throws Exception {
        CategoryUpsertRequest request = new CategoryUpsertRequest();
        request.setNameAr("فئة");
        request.setNameEn("");

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void delete_whenCategoryHasProducts_returns409() throws Exception {
        UUID id = UUID.randomUUID();
        doThrow(new ConflictException("has products")).when(categoryService).delete(id);

        mockMvc.perform(delete("/api/admin/categories/" + id))
                .andExpect(status().isConflict());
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

        mockMvc.perform(patch("/api/admin/categories/reorder")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNoContent());

        var captor = forClass(List.class);
        verify(categoryService).reorder(captor.capture());
        List<ReorderItem> captured = captor.getValue();
        assertEquals(1, captured.size());
        assertEquals(testId, captured.get(0).getId());
        assertEquals(1, captured.get(0).getDisplayOrder());
    }

    @Test
    void uploadImage_callsServiceThenDeletesPreviousImageIfAny() throws Exception {
        UUID id = UUID.randomUUID();
        CategoryAdminDto dto = new CategoryAdminDto(id, "فئة", "Category", null, null,
                "https://ik.imagekit.io/demo/new.jpg", true, 0, Instant.now(), Instant.now());
        when(categoryService.uploadImage(eq(id), any()))
                .thenReturn(new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, "old-file-id"));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "new.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/categories/" + id + "/image").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value("https://ik.imagekit.io/demo/new.jpg"));

        verify(imageKitService).delete("old-file-id");
    }

    @Test
    void uploadImage_withNoPreviousImage_doesNotCallDelete() throws Exception {
        UUID id = UUID.randomUUID();
        CategoryAdminDto dto = new CategoryAdminDto(id, "فئة", "Category", null, null,
                "https://ik.imagekit.io/demo/new.jpg", true, 0, Instant.now(), Instant.now());
        when(categoryService.uploadImage(eq(id), any()))
                .thenReturn(new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, null));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "new.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/categories/" + id + "/image").file(file))
                .andExpect(status().isOk());

        verifyNoInteractions(imageKitService);
    }

    @Test
    void deleteImage_callsServiceThenImageKitDelete() throws Exception {
        UUID id = UUID.randomUUID();
        CategoryAdminDto dto = new CategoryAdminDto(id, "فئة", "Category", null, null, null, true, 0, Instant.now(), Instant.now());
        when(categoryService.deleteImage(id))
                .thenReturn(new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, "old-file-id"));

        mockMvc.perform(delete("/api/admin/categories/" + id + "/image"))
                .andExpect(status().isOk());

        verify(imageKitService).delete("old-file-id");
    }
}
