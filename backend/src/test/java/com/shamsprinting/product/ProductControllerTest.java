package com.shamsprinting.product;

import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.product.dto.ProductPublicSummaryDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = ProductController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProductService productService;

    @Test
    void featured_returnsList() throws Exception {
        when(productService.listFeaturedPublic()).thenReturn(List.of(
                new ProductPublicSummaryDto(UUID.randomUUID(), "أ", "A", null, null, null)));

        mockMvc.perform(get("/api/products/featured"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nameEn").value("A"));
    }

    @Test
    void byCategory_returnsList() throws Exception {
        UUID categoryId = UUID.randomUUID();
        when(productService.listByCategoryPublic(categoryId)).thenReturn(List.of());

        mockMvc.perform(get("/api/categories/" + categoryId + "/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }
}
