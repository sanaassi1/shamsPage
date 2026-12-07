package com.shamsprinting.image;

import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.dto.ImageKitUploadResult;
import org.junit.jupiter.api.Test;
import static org.hamcrest.Matchers.startsWith;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class ImageKitServiceTest {

    private static final String PRIVATE_KEY = "private_test_key";

    private RestClient.Builder restClientBuilder() {
        return RestClient.builder();
    }

    @Test
    void upload_parsesUrlAndFileIdFromResponse() {
        RestClient.Builder builder = restClientBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://upload.imagekit.io/api/v1/files/upload"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header(HttpHeaders.AUTHORIZATION, startsWith("Basic ")))
                .andRespond(withSuccess(
                        "{\"url\":\"https://ik.imagekit.io/demo/products/test.jpg\",\"fileId\":\"abc123\"}",
                        MediaType.APPLICATION_JSON));

        ImageKitService service = new ImageKitService(builder, PRIVATE_KEY);
        MockMultipartFile file = new MockMultipartFile("file", "test.jpg", "image/jpeg", new byte[]{1, 2, 3});

        ImageKitUploadResult result = service.upload(file, "products");

        assertThat(result.url()).isEqualTo("https://ik.imagekit.io/demo/products/test.jpg");
        assertThat(result.fileId()).isEqualTo("abc123");
        server.verify();
    }

    @Test
    void upload_wrapsHttpErrorsInImageUploadException() {
        RestClient.Builder builder = restClientBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://upload.imagekit.io/api/v1/files/upload"))
                .andRespond(withServerError());

        ImageKitService service = new ImageKitService(builder, PRIVATE_KEY);
        MockMultipartFile file = new MockMultipartFile("file", "test.jpg", "image/jpeg", new byte[]{1, 2, 3});

        assertThatThrownBy(() -> service.upload(file, "products"))
                .isInstanceOf(ImageUploadException.class);
    }

    @Test
    void delete_sendsAuthenticatedDeleteRequest() {
        RestClient.Builder builder = restClientBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://api.imagekit.io/v1/files/abc123"))
                .andExpect(method(HttpMethod.DELETE))
                .andExpect(header(HttpHeaders.AUTHORIZATION, startsWith("Basic ")))
                .andRespond(withStatus(HttpStatus.NO_CONTENT));

        ImageKitService service = new ImageKitService(builder, PRIVATE_KEY);
        service.delete("abc123");

        server.verify();
    }

    @Test
    void delete_wrapsHttpErrorsInImageUploadException() {
        RestClient.Builder builder = restClientBuilder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("https://api.imagekit.io/v1/files/missing"))
                .andRespond(withStatus(HttpStatus.NOT_FOUND));

        ImageKitService service = new ImageKitService(builder, PRIVATE_KEY);

        assertThatThrownBy(() -> service.delete("missing")).isInstanceOf(ImageUploadException.class);
    }
}
