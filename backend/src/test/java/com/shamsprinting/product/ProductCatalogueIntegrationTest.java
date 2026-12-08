package com.shamsprinting.product;

import com.shamsprinting.AbstractPostgresIntegrationTest;
import com.shamsprinting.auth.dto.LoginRequest;
import com.shamsprinting.auth.dto.LoginResponse;
import com.shamsprinting.category.dto.CategoryAdminDto;
import com.shamsprinting.category.dto.CategoryUpsertRequest;
import com.shamsprinting.dashboard.dto.DashboardSummaryDto;
import com.shamsprinting.product.dto.ProductAdminDto;
import com.shamsprinting.product.dto.ProductPublicDetailDto;
import com.shamsprinting.product.dto.ProductUpsertRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ProductCatalogueIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired
    private TestRestTemplate restTemplate;

    @Value("${app.admin-bootstrap.username}")
    private String bootstrapUsername;

    @Value("${app.admin-bootstrap.password}")
    private String bootstrapPassword;

    @Test
    void adminAndPublicProductEndpoints_doNotFailWithLazyInitializationException() {
        HttpHeaders authHeaders = loginAsBootstrapAdmin();

        CategoryUpsertRequest categoryRequest = new CategoryUpsertRequest();
        categoryRequest.setNameAr("فئة اختبار");
        categoryRequest.setNameEn("Integration Test Category");
        ResponseEntity<CategoryAdminDto> categoryResponse = restTemplate.exchange(
                "/api/admin/categories", HttpMethod.POST,
                new HttpEntity<>(categoryRequest, authHeaders), CategoryAdminDto.class);
        assertThat(categoryResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        var categoryId = categoryResponse.getBody().id();

        ProductUpsertRequest productRequest = new ProductUpsertRequest();
        productRequest.setCategoryId(categoryId);
        productRequest.setNameAr("منتج اختبار");
        productRequest.setNameEn("Integration Test Product");
        ResponseEntity<ProductAdminDto> productResponse = restTemplate.exchange(
                "/api/admin/products", HttpMethod.POST,
                new HttpEntity<>(productRequest, authHeaders), ProductAdminDto.class);
        assertThat(productResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        var productId = productResponse.getBody().id();

        ResponseEntity<String> adminListResponse = restTemplate.exchange(
                "/api/admin/products", HttpMethod.GET, new HttpEntity<>(authHeaders), String.class);
        assertThat(adminListResponse.getStatusCode()).isEqualTo(HttpStatus.OK);

        ResponseEntity<ProductAdminDto> adminDetailResponse = restTemplate.exchange(
                "/api/admin/products/" + productId, HttpMethod.GET, new HttpEntity<>(authHeaders), ProductAdminDto.class);
        assertThat(adminDetailResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(adminDetailResponse.getBody().categoryId()).isEqualTo(categoryId);

        ResponseEntity<ProductPublicDetailDto> publicDetailResponse =
                restTemplate.getForEntity("/api/products/" + productId, ProductPublicDetailDto.class);
        assertThat(publicDetailResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(publicDetailResponse.getBody().category().id()).isEqualTo(categoryId);

        ResponseEntity<DashboardSummaryDto> dashboardResponse = restTemplate.exchange(
                "/api/admin/dashboard/summary", HttpMethod.GET, new HttpEntity<>(authHeaders), DashboardSummaryDto.class);
        assertThat(dashboardResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(dashboardResponse.getBody().totalProducts()).isGreaterThanOrEqualTo(1);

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
