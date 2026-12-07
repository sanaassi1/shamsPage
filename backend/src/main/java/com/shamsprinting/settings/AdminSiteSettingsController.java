package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.SiteSettingsAdminDto;
import com.shamsprinting.settings.dto.SiteSettingsUpdateRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/site-settings")
public class AdminSiteSettingsController {

    private final SiteSettingsService siteSettingsService;

    public AdminSiteSettingsController(SiteSettingsService siteSettingsService) {
        this.siteSettingsService = siteSettingsService;
    }

    @GetMapping
    public SiteSettingsAdminDto get() {
        return siteSettingsService.getAdmin();
    }

    @PutMapping
    public SiteSettingsAdminDto update(@Valid @RequestBody SiteSettingsUpdateRequest request) {
        return siteSettingsService.update(request);
    }
}
