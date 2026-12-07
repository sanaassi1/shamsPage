package com.shamsprinting.category;

import com.shamsprinting.category.dto.CategoryPublicDto;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.common.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = CategoryController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class CategoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CategoryService categoryService;

    @Test
    void list_returnsPublicCategories() throws Exception {
        when(categoryService.listPublic()).thenReturn(List.of(
                new CategoryPublicDto(UUID.randomUUID(), "أ", "A", null, null, null)));

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nameEn").value("A"));
    }

    @Test
    void getById_returns404WhenMissing() throws Exception {
        UUID id = UUID.randomUUID();
        when(categoryService.getPublic(id)).thenThrow(new ResourceNotFoundException("not found"));

        mockMvc.perform(get("/api/categories/" + id))
                .andExpect(status().isNotFound());
    }
}
