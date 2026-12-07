package com.shamsprinting.settings;

import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.ImageKitService;
import com.shamsprinting.settings.dto.SiteSettingsAdminDto;
import com.shamsprinting.settings.dto.SiteSettingsUpdateRequest;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/site-settings")
public class AdminSiteSettingsController {

    private static final Logger log = LoggerFactory.getLogger(AdminSiteSettingsController.class);

    private final SiteSettingsService siteSettingsService;
    private final ImageKitService imageKitService;

    public AdminSiteSettingsController(SiteSettingsService siteSettingsService, ImageKitService imageKitService) {
        this.siteSettingsService = siteSettingsService;
        this.imageKitService = imageKitService;
    }

    @GetMapping
    public SiteSettingsAdminDto get() {
        return siteSettingsService.getAdmin();
    }

    @PutMapping
    public SiteSettingsAdminDto update(@Valid @RequestBody SiteSettingsUpdateRequest request) {
        return siteSettingsService.update(request);
    }

    @PostMapping(value = "/hero-image", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public SiteSettingsAdminDto uploadHeroImage(@RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        var result = siteSettingsService.uploadHeroImage(file);
        deleteOldImageIfPresent(result.previousFileId());
        return result.settings();
    }

    @PostMapping(value = "/about-image", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public SiteSettingsAdminDto uploadAboutImage(@RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        var result = siteSettingsService.uploadAboutImage(file);
        deleteOldImageIfPresent(result.previousFileId());
        return result.settings();
    }

    private void deleteOldImageIfPresent(String fileId) {
        if (fileId == null) {
            return;
        }
        try {
            imageKitService.delete(fileId);
        } catch (ImageUploadException ex) {
            log.warn("Failed to delete superseded ImageKit asset {}", fileId, ex);
        }
    }
}
