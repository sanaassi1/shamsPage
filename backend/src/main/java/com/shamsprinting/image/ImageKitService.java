package com.shamsprinting.image;

import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.dto.ImageKitUploadResult;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
public class ImageKitService {

    private static final String UPLOAD_URL = "https://upload.imagekit.io/api/v1/files/upload";
    private static final String DELETE_URL_TEMPLATE = "https://api.imagekit.io/v1/files/{fileId}";

    private final RestClient restClient;
    private final String privateKey;

    public ImageKitService(RestClient.Builder restClientBuilder, @Value("${app.imagekit.private-key}") String privateKey) {
        this.restClient = restClientBuilder.build();
        this.privateKey = privateKey;
    }

    public ImageKitUploadResult upload(MultipartFile file, String folder) {
        try {
            MultipartBodyBuilder bodyBuilder = new MultipartBodyBuilder();
            bodyBuilder.part("file", file.getBytes()).filename(file.getOriginalFilename());
            bodyBuilder.part("fileName", file.getOriginalFilename());
            bodyBuilder.part("folder", folder);
            bodyBuilder.part("useUniqueFileName", "true");

            Map<?, ?> response = restClient.post()
                    .uri(UPLOAD_URL)
                    .headers(headers -> headers.setBasicAuth(privateKey, ""))
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(bodyBuilder.build())
                    .retrieve()
                    .body(Map.class);

            String url = String.valueOf(response.get("url"));
            String fileId = String.valueOf(response.get("fileId"));
            return new ImageKitUploadResult(url, fileId);
        } catch (RestClientException ex) {
            throw new ImageUploadException("Failed to upload image to ImageKit", ex);
        } catch (IOException ex) {
            throw new ImageUploadException("Failed to read uploaded file", ex);
        }
    }

    public void delete(String fileId) {
        try {
            restClient.delete()
                    .uri(DELETE_URL_TEMPLATE, fileId)
                    .headers(headers -> headers.setBasicAuth(privateKey, ""))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException ex) {
            throw new ImageUploadException("Failed to delete image from ImageKit (fileId=" + fileId + ")", ex);
        }
    }
}
