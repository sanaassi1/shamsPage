package com.shamsprinting.product;

import com.shamsprinting.auth.dto.LoginRequest;
import com.shamsprinting.auth.dto.LoginResponse;
import com.shamsprinting.category.dto.CategoryAdminDto;
import com.shamsprinting.category.dto.CategoryUpsertRequest;
import com.shamsprinting.product.dto.ProductAdminDto;
import com.shamsprinting.product.dto.ProductImageDto;
import com.shamsprinting.product.dto.ProductPublicDetailDto;
import com.shamsprinting.product.dto.ProductUpsertRequest;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;

import java.util.Random;

import static org.assertj.core.api.Assertions.assertThat;

@Tag("live")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ProductImageUploadLiveIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Value("${app.admin-bootstrap.username}")
    private String bootstrapUsername;

    @Value("${app.admin-bootstrap.password}")
    private String bootstrapPassword;

    @Test
    void uploadImages_acceptsFileAboveTheOldOneMegabyteFrameworkDefault() {
        HttpHeaders authHeaders = loginAsBootstrapAdmin();

        CategoryUpsertRequest categoryRequest = new CategoryUpsertRequest();
        categoryRequest.setNameAr("فئة رفع صورة كبيرة");
        categoryRequest.setNameEn("Large Image Upload Test Category");
        ResponseEntity<CategoryAdminDto> categoryResponse = restTemplate.exchange(
                "/api/admin/categories", HttpMethod.POST,
                new HttpEntity<>(categoryRequest, authHeaders), CategoryAdminDto.class);
        assertThat(categoryResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        var categoryId = categoryResponse.getBody().id();

        ProductUpsertRequest productRequest = new ProductUpsertRequest();
        productRequest.setCategoryId(categoryId);
        productRequest.setNameAr("منتج رفع صورة كبيرة");
        productRequest.setNameEn("Large Image Upload Test Product");
        ResponseEntity<ProductAdminDto> productResponse = restTemplate.exchange(
                "/api/admin/products", HttpMethod.POST,
                new HttpEntity<>(productRequest, authHeaders), ProductAdminDto.class);
        assertThat(productResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        var productId = productResponse.getBody().id();

        // 2 MB payload — specifically exercises the band between the old unconfigured 1 MB
        // Spring default and the app's intended 5 MB policy. This is the regression test for
        // that bug: before the application.yml fix, this upload would 413 before reaching
        // ImageValidation or ImageKitService at all.
        byte[] twoMegabytes = new byte[2 * 1024 * 1024];
        new Random(42).nextBytes(twoMegabytes);
        ByteArrayResource largeImage = new ByteArrayResource(twoMegabytes) {
            @Override
            public String getFilename() {
                return "large-test-image.jpg";
            }
        };

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        HttpHeaders fileHeaders = new HttpHeaders();
        fileHeaders.setContentType(MediaType.IMAGE_JPEG);
        body.add("files", new HttpEntity<>(largeImage, fileHeaders));

        HttpHeaders multipartHeaders = new HttpHeaders();
        multipartHeaders.setContentType(MediaType.MULTIPART_FORM_DATA);
        multipartHeaders.addAll(authHeaders);

        ResponseEntity<ProductImageDto[]> uploadResponse = restTemplate.exchange(
                "/api/admin/products/" + productId + "/images", HttpMethod.POST,
                new HttpEntity<>(body, multipartHeaders), ProductImageDto[].class);

        assertThat(uploadResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(uploadResponse.getBody()).hasSize(1);
        String imageId = uploadResponse.getBody()[0].id().toString();
        String uploadedUrl = uploadResponse.getBody()[0].imageUrl();
        assertThat(uploadedUrl).startsWith("https://");

        ResponseEntity<ProductPublicDetailDto> publicDetailResponse =
                restTemplate.getForEntity("/api/products/" + productId, ProductPublicDetailDto.class);
        assertThat(publicDetailResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(publicDetailResponse.getBody().imageUrls()).contains(uploadedUrl);

        restTemplate.exchange("/api/admin/products/" + productId + "/images/" + imageId,
                HttpMethod.DELETE, new HttpEntity<>(authHeaders), Void.class);
        restTemplate.exchange("/api/admin/products/" + productId, HttpMethod.DELETE, new HttpEntity<>(authHeaders), Void.class);
        restTemplate.exchange("/api/admin/categories/" + categoryId, HttpMethod.DELETE, new HttpEntity<>(authHeaders), Void.class);
    }

    private HttpHeaders loginAsBootstrapAdmin() {
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setUsername(bootstrapUsername);
        loginRequest.setPassword(bootstrapPassword);
        ResponseEntity<LoginResponse> loginResponse =
                restTemplate.postForEntity("/api/auth/login", loginRequest, LoginResponse.class);
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(loginResponse.getBody().accessToken());
        return headers;
    }
}
