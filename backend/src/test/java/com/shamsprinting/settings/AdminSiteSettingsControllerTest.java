package com.shamsprinting.settings;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.settings.dto.SiteSettingsAdminDto;
import com.shamsprinting.settings.dto.SiteSettingsUpdateRequest;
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

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminSiteSettingsController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AdminSiteSettingsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SiteSettingsService siteSettingsService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void update_withValidPayload_returns200() throws Exception {
        SiteSettingsAdminDto response = new SiteSettingsAdminDto(
                null, null, null, null, null, null, null, null, null, null, null, null,
                List.of(), null, null, "+962790000000", null, null, null, null, null, null, Instant.now());
        when(siteSettingsService.update(any())).thenReturn(response);

        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        request.setPhone("+962790000000");

        mockMvc.perform(put("/api/admin/site-settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("+962790000000"));
    }

    @Test
    void update_withInvalidPhone_returns400() throws Exception {
        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        request.setPhone("not-a-phone-number!!");

        mockMvc.perform(put("/api/admin/site-settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
