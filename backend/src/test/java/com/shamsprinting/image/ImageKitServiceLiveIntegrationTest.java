package com.shamsprinting.image;

import com.shamsprinting.image.dto.ImageKitUploadResult;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThat;

@Tag("live")
@SpringBootTest
class ImageKitServiceLiveIntegrationTest {

    // A minimal valid 1x1 PNG, so the request is a real image upload, not an arbitrary byte blob.
    private static final byte[] ONE_PIXEL_PNG = java.util.Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");

    @Autowired
    private ImageKitService imageKitService;

    @Test
    void uploadThenDelete_roundTripsAgainstRealImageKitAccount() {
        MockMultipartFile file = new MockMultipartFile("file", "live-test-pixel.png", "image/png", ONE_PIXEL_PNG);

        ImageKitUploadResult result = imageKitService.upload(file, "shams-printing-tests");

        assertThat(result.url()).isNotBlank().startsWith("https://");
        assertThat(result.fileId()).isNotBlank();

        // Clean up — must not throw.
        imageKitService.delete(result.fileId());
    }
}
