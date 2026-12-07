# ImageKit Image Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add real image upload/storage/delete to the SHAMS Printing backend using **ImageKit** (not Cloudinary — the project's original spec named Cloudinary, but the user has explicitly chosen ImageKit instead; this plan supersedes that one line of the spec). Covers category images, product images (multiple, with main-image selection and ordering), and website-settings hero/about images. "Our Work" needs no separate image concept — it already reuses each featured product's main image.

**Architecture:** Browser → Spring Boot backend (multipart upload) → ImageKit (server-side, via the backend's private key) → Postgres stores only the returned `url` + `fileId`. The backend never exposes ImageKit credentials to the frontend. No third-party ImageKit SDK dependency is used — the integration calls ImageKit's plain REST API directly via Spring's built-in `RestClient`, verified against ImageKit's official REST API docs (upload: `POST https://upload.imagekit.io/api/v1/files/upload`; delete: `DELETE https://api.imagekit.io/v1/files/{fileId}`; both authenticated with HTTP Basic Auth using the private key as username and an empty password). This sidesteps uncertainty about the official SDK's current API shape and keeps the integration testable with `MockRestServiceServer`.

**Tech Stack:** Spring Boot 3.3 (`RestClient`, already auto-configured), no new Maven dependency required.

**Spec:** `docs/superpowers/plans/2026-12-07-phase1-backend-foundation.md` (prior phase, already merged to `main`); `SHAMS_Printing_Project_Spec/DATABASE.md` and `API_SPEC.md` (image-related sections — read these as "Cloudinary" → "ImageKit" throughout; the user's chat request is the authority on provider choice).

## Global Constraints

- No Cloudinary dependency, config, or code anywhere (there was never any — Phase 1 deferred all image work; this plan is the first image-handling code in the repo).
- ImageKit credentials (`IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_URL_ENDPOINT`) live only in `backend/.env` (already configured with real values) — never in committed files, never returned in any API response.
- Only the **private key** is used by backend code (server-side Basic Auth); public key/url-endpoint are stored for later frontend use but not required for upload/delete to function.
- DTOs only at controller boundaries — never a JPA entity.
- Validate file type (`image/jpeg`, `image/png`, `image/webp` only) and size (max 5 MB) server-side before ever calling ImageKit; return 415/413 on violation, not a raw 500.
- Never delete an external ImageKit asset before the corresponding database write has committed. Where an asset becomes orphaned after a DB failure (upload succeeded, DB write failed) or an ImageKit delete fails after a DB write succeeded, log it and continue — do not fail the user-facing request for a cleanup-only failure. Document this trade-off in the README.
- Avoid the Phase 1 "self-invocation bypasses `@Transactional`" class of bug: every `@Transactional` method in this plan is called across a bean boundary (controller → service, or service → service), never invoked on `this` from within the same class.
- Preserve all existing DTO/API shapes from Phase 1 where possible — only additive changes (new fields, new endpoints), no renames/removals of anything already shipped.
- Keep the project building and tests passing at the end of every task. At least one task in this plan must prove the integration against the **real** ImageKit account (the credentials already in `backend/.env`), not just mocks — per the user's explicit "do not assume complete until tested successfully."

---

## Task 1: ImageKit REST client, exceptions, and file validation

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/image/ImageKitService.java`
- Create: `backend/src/main/java/com/shamsprinting/image/dto/ImageKitUploadResult.java`
- Create: `backend/src/main/java/com/shamsprinting/image/ImageValidation.java`
- Create: `backend/src/main/java/com/shamsprinting/common/ImageUploadException.java`
- Create: `backend/src/main/java/com/shamsprinting/common/UnsupportedFileTypeException.java`
- Create: `backend/src/main/java/com/shamsprinting/common/FileTooLargeException.java`
- Modify: `backend/src/main/java/com/shamsprinting/common/GlobalExceptionHandler.java` (add 4 handlers)
- Modify: `backend/src/main/resources/application.yml` (add `app.imagekit.*`)
- Test: `backend/src/test/java/com/shamsprinting/image/ImageKitServiceTest.java`
- Test: `backend/src/test/java/com/shamsprinting/image/ImageValidationTest.java`

**Interfaces:**
- Produces: `ImageKitService.upload(MultipartFile, String folder): ImageKitUploadResult`, `.delete(String fileId): void`; `ImageValidation.validate(MultipartFile)` (throws `UnsupportedFileTypeException`/`FileTooLargeException`/`IllegalArgumentException`). Consumed by every later task in this plan.

- [ ] **Step 1: Add the ImageKit config block to `application.yml`**

Add this top-level block (alongside the existing `app:` section — merge into it, don't duplicate the `app:` key):

```yaml
  imagekit:
    private-key: ${IMAGEKIT_PRIVATE_KEY}
    public-key: ${IMAGEKIT_PUBLIC_KEY}
    url-endpoint: ${IMAGEKIT_URL_ENDPOINT}
```

- [ ] **Step 2: Write the failing `ImageValidationTest`**

```java
package com.shamsprinting.image;

import com.shamsprinting.common.FileTooLargeException;
import com.shamsprinting.common.UnsupportedFileTypeException;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImageValidationTest {

    @Test
    void validate_acceptsAllowedTypeWithinSizeLimit() {
        MockMultipartFile file = new MockMultipartFile("file", "photo.jpg", "image/jpeg", new byte[1024]);
        assertThatCode(() -> ImageValidation.validate(file)).doesNotThrowAnyException();
    }

    @Test
    void validate_rejectsDisallowedContentType() {
        MockMultipartFile file = new MockMultipartFile("file", "doc.pdf", "application/pdf", new byte[1024]);
        assertThatThrownBy(() -> ImageValidation.validate(file)).isInstanceOf(UnsupportedFileTypeException.class);
    }

    @Test
    void validate_rejectsFileOverSizeLimit() {
        byte[] tooLarge = new byte[6 * 1024 * 1024];
        MockMultipartFile file = new MockMultipartFile("file", "big.png", "image/png", tooLarge);
        assertThatThrownBy(() -> ImageValidation.validate(file)).isInstanceOf(FileTooLargeException.class);
    }

    @Test
    void validate_rejectsEmptyFile() {
        MockMultipartFile file = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);
        assertThatThrownBy(() -> ImageValidation.validate(file)).isInstanceOf(IllegalArgumentException.class);
    }
}
```

- [ ] **Step 3: Run it and confirm it fails**

Run (from `backend/`): `mvn -q test -Dtest=ImageValidationTest`
Expected: FAIL — `ImageValidation`, `UnsupportedFileTypeException`, `FileTooLargeException` don't exist.

- [ ] **Step 4: Implement the exception types**

```java
package com.shamsprinting.common;

public class ImageUploadException extends RuntimeException {
    public ImageUploadException(String message, Throwable cause) {
        super(message, cause);
    }
}
```

```java
package com.shamsprinting.common;

public class UnsupportedFileTypeException extends RuntimeException {
    public UnsupportedFileTypeException(String message) {
        super(message);
    }
}
```

```java
package com.shamsprinting.common;

public class FileTooLargeException extends RuntimeException {
    public FileTooLargeException(String message) {
        super(message);
    }
}
```

- [ ] **Step 5: Implement `ImageValidation`**

```java
package com.shamsprinting.image;

import com.shamsprinting.common.FileTooLargeException;
import com.shamsprinting.common.UnsupportedFileTypeException;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

public final class ImageValidation {

    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    public static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("image/jpeg", "image/png", "image/webp");

    private ImageValidation() {
    }

    public static void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File is required");
        }
        if (!ALLOWED_CONTENT_TYPES.contains(file.getContentType())) {
            throw new UnsupportedFileTypeException(
                    "Unsupported file type: " + file.getContentType() + ". Allowed: " + ALLOWED_CONTENT_TYPES);
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new FileTooLargeException(
                    "File exceeds the maximum allowed size of " + (MAX_FILE_SIZE_BYTES / (1024 * 1024)) + " MB");
        }
    }
}
```

- [ ] **Step 6: Run `ImageValidationTest` and confirm it passes**

Run: `mvn -q test -Dtest=ImageValidationTest`
Expected: PASS.

- [ ] **Step 7: Write the failing `ImageKitServiceTest`**

```java
package com.shamsprinting.image;

import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.dto.ImageKitUploadResult;
import org.junit.jupiter.api.Test;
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
```

- [ ] **Step 8: Run it and confirm it fails**

Run: `mvn -q test -Dtest=ImageKitServiceTest`
Expected: FAIL — `ImageKitService`, `ImageKitUploadResult` don't exist.

- [ ] **Step 9: Implement `ImageKitUploadResult` and `ImageKitService`**

```java
package com.shamsprinting.image.dto;

public record ImageKitUploadResult(String url, String fileId) {
}
```

```java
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
```

- [ ] **Step 10: Run `ImageKitServiceTest` and confirm it passes**

Run: `mvn -q test -Dtest=ImageKitServiceTest`
Expected: PASS.

- [ ] **Step 11: Add the 4 new exception handlers to `GlobalExceptionHandler`**

Add these imports: `com.shamsprinting.common.ImageUploadException` is already in-package (no import needed); add `org.springframework.web.multipart.MaxUploadSizeExceededException`. Add these methods (place before the final `Exception.class` catch-all):

```java
    @ExceptionHandler(UnsupportedFileTypeException.class)
    public ResponseEntity<ApiError> handleUnsupportedFileType(UnsupportedFileTypeException ex) {
        return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                .body(ApiError.of(415, "UNSUPPORTED_FILE_TYPE", ex.getMessage()));
    }

    @ExceptionHandler({FileTooLargeException.class, MaxUploadSizeExceededException.class})
    public ResponseEntity<ApiError> handleFileTooLarge(Exception ex) {
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(ApiError.of(413, "FILE_TOO_LARGE", "Uploaded file is too large"));
    }

    @ExceptionHandler(ImageUploadException.class)
    public ResponseEntity<ApiError> handleImageUploadFailure(ImageUploadException ex) {
        log.error("Image upload/delete failure", ex);
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(ApiError.of(502, "IMAGE_PROVIDER_ERROR", "Image storage provider request failed"));
    }
```

(`UnsupportedFileTypeException`/`FileTooLargeException`/`ImageUploadException` are already in the same `com.shamsprinting.common` package as `GlobalExceptionHandler`, so no import is needed for those three.)

- [ ] **Step 12: Run the full suite**

Run: `mvn -q test`
Expected: PASS — all pre-existing tests plus the new ones (expect 50 + 6 = 56; verify the real number from `target/surefire-reports/*.txt`, don't guess).

- [ ] **Step 13: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/image backend/src/main/java/com/shamsprinting/common/ImageUploadException.java backend/src/main/java/com/shamsprinting/common/UnsupportedFileTypeException.java backend/src/main/java/com/shamsprinting/common/FileTooLargeException.java backend/src/main/java/com/shamsprinting/common/GlobalExceptionHandler.java backend/src/main/resources/application.yml backend/src/test/java/com/shamsprinting/image
git commit -m "feat(backend): add ImageKit REST client, validation, and error handling"
```

---

## Task 2: Live ImageKit integration test (real account, real network)

This is the task that satisfies "do not assume complete until tested successfully" for the core integration itself, before any other code is built on top of it. It proves `ImageKitService` works against the **real** account behind `backend/.env`'s credentials — not a mock.

**Files:**
- Test: `backend/src/test/java/com/shamsprinting/image/ImageKitServiceLiveIntegrationTest.java`

**Interfaces:**
- Consumes: `ImageKitService` (Task 1), real `backend/.env` credentials via Spring's `@Value` injection in a `@SpringBootTest`.
- Produces: nothing new — this is a verification-only task.

- [ ] **Step 1: Write the test**

```java
package com.shamsprinting.image;

import com.shamsprinting.image.dto.ImageKitUploadResult;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;

import static org.assertj.core.api.Assertions.assertThat;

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
```

- [ ] **Step 2: Run it against the real account**

Run: `mvn -q test -Dtest=ImageKitServiceLiveIntegrationTest`
Expected: PASS, with a real `url`/`fileId` pair returned and no exception on delete. If this fails, STOP and report the exact error — it means either the credentials in `backend/.env` are wrong, or the REST contract assumed in Task 1 doesn't match reality for this account. Do not proceed to Task 3 until this genuinely passes.

- [ ] **Step 3: Manually confirm in the ImageKit dashboard (one-time, human-in-the-loop)**

Note in your report that a file named `live-test-pixel.png` should have briefly appeared under the `shams-printing-tests` folder in the ImageKit Media Library during this run and been removed by the delete call. This is a sanity note for the report, not an automated step.

- [ ] **Step 4: Run the full suite**

Run: `mvn -q test`
Expected: PASS, real total noted (56 + 1 = 57; verify).

- [ ] **Step 5: Commit**

```bash
git add backend/src/test/java/com/shamsprinting/image/ImageKitServiceLiveIntegrationTest.java
git commit -m "test(backend): prove ImageKit upload/delete against the real account"
```

---

## Task 3: `product_images` table, entity, and repository

**Files:**
- Create: `backend/src/main/resources/db/migration/V5__create_product_images_table.sql`
- Create: `backend/src/main/java/com/shamsprinting/product/ProductImage.java`
- Create: `backend/src/main/java/com/shamsprinting/product/ProductImageRepository.java`
- Test: `backend/src/test/java/com/shamsprinting/product/ProductImageRepositoryTest.java`

**Interfaces:**
- Produces: `ProductImage{id: UUID, product: Product, imageUrl, imagekitFileId, isMain, displayOrder, createdAt}`; `ProductImageRepository.findByProductIdOrderByDisplayOrderAsc(UUID): List<ProductImage>`, `.findByIdAndProductId(UUID, UUID): Optional<ProductImage>`, `.existsByProductId(UUID): boolean`, `.findTopByProductIdOrderByDisplayOrderDesc(UUID): Optional<ProductImage>`. Consumed by Task 4.

- [ ] **Step 1: Write the migration**

```sql
CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    image_url VARCHAR(500) NOT NULL,
    imagekit_file_id VARCHAR(255) NOT NULL,
    is_main BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product_id ON product_images (product_id);
```

- [ ] **Step 2: Write the failing repository test**

```java
package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.ANY)
@TestPropertySource(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class ProductImageRepositoryTest {

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @Autowired
    private ProductImageRepository productImageRepository;

    @Test
    void findByProductIdOrderByDisplayOrderAsc_returnsInOrder() {
        Product product = persistProduct();

        productImageRepository.save(image(product, 2, false));
        productImageRepository.save(image(product, 0, true));
        productImageRepository.save(image(product, 1, false));

        var result = productImageRepository.findByProductIdOrderByDisplayOrderAsc(product.getId());

        assertThat(result).extracting(ProductImage::getDisplayOrder).containsExactly(0, 1, 2);
    }

    @Test
    void existsByProductId_reflectsPersistedImages() {
        Product product = persistProduct();
        assertThat(productImageRepository.existsByProductId(product.getId())).isFalse();

        productImageRepository.save(image(product, 0, true));

        assertThat(productImageRepository.existsByProductId(product.getId())).isTrue();
    }

    @Test
    void findByIdAndProductId_onlyMatchesOwningProduct() {
        Product productA = persistProduct();
        Product productB = persistProduct();
        ProductImage saved = productImageRepository.save(image(productA, 0, true));

        assertThat(productImageRepository.findByIdAndProductId(saved.getId(), productA.getId())).isPresent();
        assertThat(productImageRepository.findByIdAndProductId(saved.getId(), productB.getId())).isEmpty();
    }

    private Product persistProduct() {
        Category category = Category.builder().nameAr("فئة").nameEn("Category").isActive(true).displayOrder(0).build();
        entityManager.persist(category);
        Product product = Product.builder()
                .category(category).nameAr("منتج").nameEn("Product")
                .isActive(true).isFeatured(false).displayOrder(0).build();
        entityManager.persist(product);
        entityManager.flush();
        return product;
    }

    private ProductImage image(Product product, int order, boolean main) {
        return ProductImage.builder()
                .product(product)
                .imageUrl("https://ik.imagekit.io/demo/test-" + order + ".jpg")
                .imagekitFileId("file-" + order)
                .isMain(main)
                .displayOrder(order)
                .build();
    }
}
```

- [ ] **Step 3: Run and confirm it fails**

Run: `mvn -q test -Dtest=ProductImageRepositoryTest`
Expected: FAIL — `ProductImage`, `ProductImageRepository` don't exist.

- [ ] **Step 4: Implement the entity**

```java
package com.shamsprinting.product;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "product_images")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductImage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "image_url", nullable = false, length = 500)
    private String imageUrl;

    @Column(name = "imagekit_file_id", nullable = false, length = 255)
    private String imagekitFileId;

    @Column(name = "is_main", nullable = false)
    private boolean isMain;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        createdAt = Instant.now();
    }
}
```

- [ ] **Step 5: Implement the repository**

```java
package com.shamsprinting.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {
    List<ProductImage> findByProductIdOrderByDisplayOrderAsc(UUID productId);

    Optional<ProductImage> findByIdAndProductId(UUID id, UUID productId);

    boolean existsByProductId(UUID productId);

    Optional<ProductImage> findTopByProductIdOrderByDisplayOrderDesc(UUID productId);
}
```

**Note on `ProductImage.product`:** this is `LAZY`, same as `Product.category` in Phase 1. Unlike Phase 1's bug, nothing in this plan ever maps a `ProductImage` back through `.getProduct()` — `ProductImageMapper` (Task 4) only reads `ProductImage`'s own scalar fields, never the association. No transaction-boundary risk here by construction; keep it that way in later tasks.

- [ ] **Step 6: Run and confirm it passes, then run the smoke test and full suite**

Run: `mvn -q test -Dtest=ProductImageRepositoryTest`
Expected: PASS.

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — Flyway applies `V5__create_product_images_table.sql`.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/resources/db/migration/V5__create_product_images_table.sql backend/src/main/java/com/shamsprinting/product/ProductImage.java backend/src/main/java/com/shamsprinting/product/ProductImageRepository.java backend/src/test/java/com/shamsprinting/product/ProductImageRepositoryTest.java
git commit -m "feat(backend): add product_images table, entity, and repository"
```

---

## Task 4: Product image service logic

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ProductImageDto.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ProductImageDeleteResult.java`
- Modify: `backend/src/main/java/com/shamsprinting/product/dto/ProductAdminDto.java` (add `images` field, last position)
- Modify: `backend/src/main/java/com/shamsprinting/product/ProductImageRepository.java` (add `findByProductIdAndIsMainTrue`)
- Modify: `backend/src/main/java/com/shamsprinting/product/ProductMapper.java` (rewrite — see below)
- Modify: `backend/src/main/java/com/shamsprinting/product/ProductService.java` (rewrite — see below)
- Test: `backend/src/test/java/com/shamsprinting/product/ProductServiceTest.java` (modify `setUp()`, add new tests)

**Interfaces:**
- Consumes: `ImageKitService`/`ImageValidation` (Task 1), `ProductImageRepository` (Task 3).
- Produces: `ProductService.uploadImages(UUID, List<MultipartFile>): List<ProductImageDto>`, `.setMainImage(UUID, UUID): List<ProductImageDto>`, `.reorderImages(UUID, List<ReorderItem>): List<ProductImageDto>`, `.deleteImageRecord(UUID, UUID): ProductImageDeleteResult` — this last one deliberately does NOT call `ImageKitService` itself; it returns the `fileId` to delete so the caller (Task 5's controller) can call `ImageKitService.delete(...)` only after this `@Transactional` method's DB write has committed, avoiding the Phase 1 self-invocation pitfall by keeping the two calls on two different beans invoked from a third (the controller).

- [ ] **Step 1: Create the new DTOs**

```java
package com.shamsprinting.product.dto;

import java.util.UUID;

public record ProductImageDto(UUID id, String imageUrl, boolean isMain, int displayOrder) {
}
```

```java
package com.shamsprinting.product.dto;

import java.util.List;

public record ProductImageDeleteResult(String imagekitFileId, List<ProductImageDto> images) {
}
```

- [ ] **Step 2: Add the `images` field to `ProductAdminDto`**

```java
package com.shamsprinting.product.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ProductAdminDto(
        UUID id,
        UUID categoryId,
        String categoryNameEn,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        boolean isFeatured,
        boolean isActive,
        int displayOrder,
        Instant createdAt,
        Instant updatedAt,
        List<ProductImageDto> images
) {
}
```

- [ ] **Step 3: Add the repository method**

Add to `ProductImageRepository` (from Task 3):

```java
    java.util.Optional<ProductImage> findByProductIdAndIsMainTrue(UUID productId);
```

- [ ] **Step 4: Update the existing `ProductServiceTest` to the new constructor shape**

Add two new mock fields and update `setUp()`:

```java
    @Mock
    private ProductImageRepository productImageRepository;

    @Mock
    private com.shamsprinting.image.ImageKitService imageKitService;
```

```java
    @BeforeEach
    void setUp() {
        service = new ProductService(productRepository, categoryRepository, productImageRepository, imageKitService);
    }
```

Run: `mvn -q test -Dtest=ProductServiceTest` — expect the 4 pre-existing tests to still pass once the rewritten `ProductService` (Step 6) is in place; they don't touch images.

- [ ] **Step 5: Write the new failing tests (append to `ProductServiceTest`)**

```java
    @Test
    void uploadImages_firstImageBecomesMainAndOrderIncrements() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productImageRepository.findByProductIdAndIsMainTrue(productId)).thenReturn(Optional.empty());
        when(productImageRepository.findTopByProductIdOrderByDisplayOrderDesc(productId)).thenReturn(Optional.empty());
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        when(imageKitService.upload(any(), eq("products/" + productId)))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/a.jpg", "file-a"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "a.jpg", "image/jpeg", new byte[]{1});

        service.uploadImages(productId, List.of(file));

        ArgumentCaptor<ProductImage> captor = ArgumentCaptor.forClass(ProductImage.class);
        verify(productImageRepository).save(captor.capture());
        assertThat(captor.getValue().isMain()).isTrue();
        assertThat(captor.getValue().getDisplayOrder()).isEqualTo(0);
        assertThat(captor.getValue().getImageUrl()).isEqualTo("https://ik.imagekit.io/demo/a.jpg");
    }

    @Test
    void uploadImages_doesNotOverrideExistingMainImage() {
        UUID productId = UUID.randomUUID();
        Product product = Product.builder().id(productId).build();
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productImageRepository.findByProductIdAndIsMainTrue(productId))
                .thenReturn(Optional.of(ProductImage.builder().isMain(true).build()));
        when(productImageRepository.findTopByProductIdOrderByDisplayOrderDesc(productId))
                .thenReturn(Optional.of(ProductImage.builder().displayOrder(0).build()));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of());
        when(imageKitService.upload(any(), any()))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/b.jpg", "file-b"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "b.jpg", "image/jpeg", new byte[]{1});

        service.uploadImages(productId, List.of(file));

        ArgumentCaptor<ProductImage> captor = ArgumentCaptor.forClass(ProductImage.class);
        verify(productImageRepository).save(captor.capture());
        assertThat(captor.getValue().isMain()).isFalse();
        assertThat(captor.getValue().getDisplayOrder()).isEqualTo(1);
    }

    @Test
    void setMainImage_promotesTargetAndDemotesOthers() {
        UUID productId = UUID.randomUUID();
        UUID targetId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        ProductImage target = ProductImage.builder().id(targetId).isMain(false).build();
        ProductImage other = ProductImage.builder().id(otherId).isMain(true).build();
        when(productImageRepository.findByIdAndProductId(targetId, productId)).thenReturn(Optional.of(target));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of(other, target));

        service.setMainImage(productId, targetId);

        assertThat(target.isMain()).isTrue();
        assertThat(other.isMain()).isFalse();
        verify(productImageRepository).saveAll(List.of(other, target));
    }

    @Test
    void setMainImage_throwsWhenImageNotFoundForProduct() {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        when(productImageRepository.findByIdAndProductId(imageId, productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.setMainImage(productId, imageId))
                .isInstanceOf(com.shamsprinting.common.ResourceNotFoundException.class);
    }

    @Test
    void deleteImageRecord_promotesFirstRemainingImageWhenDeletedWasMain() {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        ProductImage toDelete = ProductImage.builder().id(imageId).isMain(true).imagekitFileId("file-x").build();
        ProductImage remaining = ProductImage.builder().id(UUID.randomUUID()).isMain(false).build();
        when(productImageRepository.findByIdAndProductId(imageId, productId)).thenReturn(Optional.of(toDelete));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of(remaining));

        var result = service.deleteImageRecord(productId, imageId);

        assertThat(result.imagekitFileId()).isEqualTo("file-x");
        assertThat(remaining.isMain()).isTrue();
        verify(productImageRepository).delete(toDelete);
        verify(productImageRepository).save(remaining);
        verifyNoInteractions(imageKitService);
    }

    @Test
    void deleteImageRecord_doesNotPromoteWhenDeletedImageWasNotMain() {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        ProductImage toDelete = ProductImage.builder().id(imageId).isMain(false).imagekitFileId("file-y").build();
        ProductImage remaining = ProductImage.builder().id(UUID.randomUUID()).isMain(true).build();
        when(productImageRepository.findByIdAndProductId(imageId, productId)).thenReturn(Optional.of(toDelete));
        when(productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId)).thenReturn(List.of(remaining));

        service.deleteImageRecord(productId, imageId);

        assertThat(remaining.isMain()).isTrue();
        verify(productImageRepository, never()).save(any());
    }
```

Add these imports to the top of `ProductServiceTest.java` if not already present: `org.mockito.ArgumentCaptor`, `static org.mockito.Mockito.verify`, `static org.mockito.Mockito.verifyNoInteractions`, `static org.mockito.ArgumentMatchers.any`, `static org.mockito.ArgumentMatchers.eq`.

- [ ] **Step 6: Run and confirm the new tests fail**

Run: `mvn -q test -Dtest=ProductServiceTest`
Expected: FAIL — the new methods don't exist on `ProductService` yet.

- [ ] **Step 7: Rewrite `ProductMapper`**

```java
package com.shamsprinting.product;

import com.shamsprinting.product.dto.*;

import java.util.List;

public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductPublicSummaryDto toPublicSummary(Product product, String mainImageUrl) {
        return new ProductPublicSummaryDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                mainImageUrl);
    }

    public static ProductPublicDetailDto toPublicDetail(Product product, List<String> imageUrls) {
        CategorySummaryDto category = new CategorySummaryDto(
                product.getCategory().getId(),
                product.getCategory().getNameAr(),
                product.getCategory().getNameEn());
        return new ProductPublicDetailDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                category,
                imageUrls);
    }

    public static ProductAdminDto toAdminDto(Product product) {
        return toAdminDto(product, List.of());
    }

    public static ProductAdminDto toAdminDto(Product product, List<ProductImageDto> images) {
        return new ProductAdminDto(
                product.getId(),
                product.getCategory().getId(),
                product.getCategory().getNameEn(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                product.isFeatured(),
                product.isActive(),
                product.getDisplayOrder(),
                product.getCreatedAt(),
                product.getUpdatedAt(),
                images);
    }

    public static ProductImageDto toImageDto(ProductImage image) {
        return new ProductImageDto(image.getId(), image.getImageUrl(), image.isMain(), image.getDisplayOrder());
    }
}
```

`DashboardService` calls `ProductMapper::toAdminDto` as a method reference against `Function<Product, ProductAdminDto>` — the new single-arg `toAdminDto(Product)` overload above keeps that call site compiling and behaving exactly as before (dashboard cards get an empty `images` list, which is fine — the dashboard summary doesn't need full image lists). **Do not modify `DashboardService.java` in this task.**

- [ ] **Step 8: Rewrite `ProductService`**

```java
package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.image.ImageKitService;
import com.shamsprinting.image.ImageValidation;
import com.shamsprinting.image.dto.ImageKitUploadResult;
import com.shamsprinting.product.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductImageRepository productImageRepository;
    private final ImageKitService imageKitService;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository,
                           ProductImageRepository productImageRepository, ImageKitService imageKitService) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.productImageRepository = productImageRepository;
        this.imageKitService = imageKitService;
    }

    public List<ProductPublicSummaryDto> listFeaturedPublic() {
        return productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc().stream()
                .map(p -> ProductMapper.toPublicSummary(p, mainImageUrlOrNull(p.getId())))
                .toList();
    }

    public List<ProductPublicSummaryDto> listByCategoryPublic(UUID categoryId) {
        categoryRepository.findByIdAndIsActiveTrue(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        return productRepository.findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(categoryId).stream()
                .map(p -> ProductMapper.toPublicSummary(p, mainImageUrlOrNull(p.getId())))
                .toList();
    }

    public ProductPublicDetailDto getPublic(UUID id) {
        Product product = productRepository.findByIdAndIsActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        List<String> imageUrls = productImageRepository.findByProductIdOrderByDisplayOrderAsc(id).stream()
                .map(ProductImage::getImageUrl)
                .toList();
        return ProductMapper.toPublicDetail(product, imageUrls);
    }

    public List<ProductAdminDto> listAdmin() {
        return productRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(p -> ProductMapper.toAdminDto(p, toImageDtos(p.getId())))
                .toList();
    }

    public ProductAdminDto getAdmin(UUID id) {
        Product product = findOrThrow(id);
        return ProductMapper.toAdminDto(product, toImageDtos(id));
    }

    @Transactional
    public ProductAdminDto create(ProductUpsertRequest request) {
        Category category = requireCategory(request.getCategoryId());
        int nextOrder = productRepository.findTopByOrderByDisplayOrderDesc()
                .map(p -> p.getDisplayOrder() + 1)
                .orElse(0);
        Product product = Product.builder()
                .category(category)
                .nameAr(request.getNameAr())
                .nameEn(request.getNameEn())
                .descriptionAr(request.getDescriptionAr())
                .descriptionEn(request.getDescriptionEn())
                .isActive(true)
                .isFeatured(false)
                .displayOrder(nextOrder)
                .build();
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto update(UUID id, ProductUpsertRequest request) {
        Product product = findOrThrow(id);
        product.setCategory(requireCategory(request.getCategoryId()));
        product.setNameAr(request.getNameAr());
        product.setNameEn(request.getNameEn());
        product.setDescriptionAr(request.getDescriptionAr());
        product.setDescriptionEn(request.getDescriptionEn());
        return ProductMapper.toAdminDto(productRepository.save(product), toImageDtos(id));
    }

    @Transactional
    public ProductAdminDto setStatus(UUID id, boolean isActive) {
        Product product = findOrThrow(id);
        product.setActive(isActive);
        return ProductMapper.toAdminDto(productRepository.save(product), toImageDtos(id));
    }

    @Transactional
    public ProductAdminDto setFeatured(UUID id, boolean isFeatured) {
        Product product = findOrThrow(id);
        product.setFeatured(isFeatured);
        return ProductMapper.toAdminDto(productRepository.save(product), toImageDtos(id));
    }

    @Transactional
    public void reorder(List<ReorderItem> items) {
        for (ReorderItem item : items) {
            Product product = findOrThrow(item.getId());
            product.setDisplayOrder(item.getDisplayOrder());
            productRepository.save(product);
        }
    }

    @Transactional
    public void delete(UUID id) {
        Product product = findOrThrow(id);
        productRepository.deleteById(product.getId());
    }

    @Transactional
    public List<ProductImageDto> uploadImages(UUID productId, List<MultipartFile> files) {
        Product product = findOrThrow(productId);
        boolean hasMainAlready = productImageRepository.findByProductIdAndIsMainTrue(productId).isPresent();
        int nextOrder = productImageRepository.findTopByProductIdOrderByDisplayOrderDesc(productId)
                .map(i -> i.getDisplayOrder() + 1)
                .orElse(0);
        for (MultipartFile file : files) {
            ImageValidation.validate(file);
            ImageKitUploadResult uploaded = imageKitService.upload(file, "products/" + productId);
            boolean makeMain = !hasMainAlready;
            ProductImage image = ProductImage.builder()
                    .product(product)
                    .imageUrl(uploaded.url())
                    .imagekitFileId(uploaded.fileId())
                    .isMain(makeMain)
                    .displayOrder(nextOrder++)
                    .build();
            productImageRepository.save(image);
            if (makeMain) {
                hasMainAlready = true;
            }
        }
        return toImageDtos(productId);
    }

    @Transactional
    public List<ProductImageDto> setMainImage(UUID productId, UUID imageId) {
        productImageRepository.findByIdAndProductId(imageId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + imageId));
        List<ProductImage> images = productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId);
        for (ProductImage image : images) {
            image.setMain(image.getId().equals(imageId));
        }
        productImageRepository.saveAll(images);
        return toImageDtos(productId);
    }

    @Transactional
    public List<ProductImageDto> reorderImages(UUID productId, List<ReorderItem> items) {
        for (ReorderItem item : items) {
            ProductImage image = productImageRepository.findByIdAndProductId(item.getId(), productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + item.getId()));
            image.setDisplayOrder(item.getDisplayOrder());
            productImageRepository.save(image);
        }
        return toImageDtos(productId);
    }

    @Transactional
    public ProductImageDeleteResult deleteImageRecord(UUID productId, UUID imageId) {
        ProductImage image = productImageRepository.findByIdAndProductId(imageId, productId)
                .orElseThrow(() -> new ResourceNotFoundException("Image not found: " + imageId));
        String fileId = image.getImagekitFileId();
        boolean wasMain = image.isMain();
        productImageRepository.delete(image);
        List<ProductImage> remaining = productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId);
        if (wasMain && !remaining.isEmpty()) {
            ProductImage newMain = remaining.get(0);
            newMain.setMain(true);
            productImageRepository.save(newMain);
        }
        List<ProductImageDto> images = remaining.stream().map(ProductMapper::toImageDto).toList();
        return new ProductImageDeleteResult(fileId, images);
    }

    private Category requireCategory(UUID categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "categoryId does not reference an existing category: " + categoryId));
    }

    private Product findOrThrow(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    private List<ProductImageDto> toImageDtos(UUID productId) {
        return productImageRepository.findByProductIdOrderByDisplayOrderAsc(productId).stream()
                .map(ProductMapper::toImageDto)
                .toList();
    }

    private String mainImageUrlOrNull(UUID productId) {
        return productImageRepository.findByProductIdAndIsMainTrue(productId)
                .map(ProductImage::getImageUrl)
                .orElse(null);
    }
}
```

**Deliberate design note — do not "fix" this in review:** `deleteImageRecord` never calls `imageKitService`. That orchestration lives in Task 5's controller precisely so the external delete only fires after this method's transaction has committed (see this task's Interfaces note above). Flagging this up front since a reviewer unfamiliar with that intent could otherwise read it as an incomplete implementation.

- [ ] **Step 9: Run `ProductServiceTest` and confirm it passes**

Run: `mvn -q test -Dtest=ProductServiceTest`
Expected: PASS — all original 4 tests plus the 6 new ones (10 total).

- [ ] **Step 10: Run the full suite**

Run: `mvn -q test`
Expected: PASS — note this will currently fail to COMPILE `AdminProductControllerTest.java` and `AdminProductController.java` is unaffected yet, because `ProductAdminDto` now has 13 fields but `AdminProductControllerTest.java` still constructs it with 12 (Task 13's `setFeatured_returnsUpdatedProduct` test). **This is expected and intentional** — Task 5 fixes it. If you want a green full-suite checkpoint before moving on, you may append `, List.of()` to that one constructor call and add `import java.util.List;` to `AdminProductControllerTest.java` right now; otherwise leave the compile error for Task 5 to resolve as its first step.

- [ ] **Step 11: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/product backend/src/test/java/com/shamsprinting/product/ProductServiceTest.java
git commit -m "feat(backend): add product image upload/main-image/reorder/delete service logic"
```

---

## Task 5: Product image admin endpoints

**Files:**
- Modify: `backend/src/main/java/com/shamsprinting/product/AdminProductController.java` (add 4 endpoints + `ImageKitService` dependency)
- Modify: `backend/src/test/java/com/shamsprinting/product/AdminProductControllerTest.java` (fix the now-13-field `ProductAdminDto` construction; add new tests)

**Interfaces:**
- Consumes: `ProductService.uploadImages/setMainImage/reorderImages/deleteImageRecord` (Task 4), `ImageKitService.delete` (Task 1).
- Produces: `POST /api/admin/products/{productId}/images` (multipart, field name `files`, multiple), `PATCH /api/admin/products/{productId}/images/{imageId}/main`, `PATCH /api/admin/products/{productId}/images/reorder`, `DELETE /api/admin/products/{productId}/images/{imageId}`.

- [ ] **Step 1: Fix the existing test's now-stale DTO construction**

In `AdminProductControllerTest.java`, add `import java.util.List;` and change:

```java
        ProductAdminDto response = new ProductAdminDto(
                id, UUID.randomUUID(), "Cat", "منتج", "Product", null, null, true, true, 0, Instant.now(), Instant.now());
```

to:

```java
        ProductAdminDto response = new ProductAdminDto(
                id, UUID.randomUUID(), "Cat", "منتج", "Product", null, null, true, true, 0, Instant.now(), Instant.now(), List.of());
```

- [ ] **Step 2: Run the full suite and confirm it now compiles and passes**

Run: `mvn -q test`
Expected: PASS — real total noted (expect roughly 57 + 10 (Task 3's 3 + Task 4's 6 new, minus none removed... recount from the real surefire output; don't guess).

- [ ] **Step 3: Write the failing new controller tests (append to `AdminProductControllerTest`)**

```java
    @Test
    void uploadImages_delegatesToService() throws Exception {
        UUID productId = UUID.randomUUID();
        when(productService.uploadImages(eq(productId), any()))
                .thenReturn(List.of(new ProductImageDto(UUID.randomUUID(), "https://ik.imagekit.io/demo/a.jpg", true, 0)));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "files", "a.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/products/" + productId + "/images").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].isMain").value(true));
    }

    @Test
    void deleteImage_callsServiceThenImageKitDelete() throws Exception {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        when(productService.deleteImageRecord(productId, imageId))
                .thenReturn(new ProductImageDeleteResult("file-123", List.of()));

        mockMvc.perform(delete("/api/admin/products/" + productId + "/images/" + imageId))
                .andExpect(status().isOk());

        verify(imageKitService).delete("file-123");
    }

    @Test
    void deleteImage_stillReturns200WhenImageKitDeleteFails() throws Exception {
        UUID productId = UUID.randomUUID();
        UUID imageId = UUID.randomUUID();
        when(productService.deleteImageRecord(productId, imageId))
                .thenReturn(new ProductImageDeleteResult("file-456", List.of()));
        doThrow(new com.shamsprinting.common.ImageUploadException("boom", new RuntimeException()))
                .when(imageKitService).delete("file-456");

        mockMvc.perform(delete("/api/admin/products/" + productId + "/images/" + imageId))
                .andExpect(status().isOk());
    }
```

Add `@MockBean private com.shamsprinting.image.ImageKitService imageKitService;` to the test class, and these static imports if not already present: `static org.mockito.Mockito.doThrow`, `static org.mockito.ArgumentMatchers.any`.

- [ ] **Step 4: Run and confirm they fail**

Run: `mvn -q test -Dtest=AdminProductControllerTest`
Expected: FAIL — the 4 new endpoints don't exist on `AdminProductController` yet.

- [ ] **Step 5: Implement the controller**

```java
package com.shamsprinting.product;

import com.shamsprinting.common.ImageUploadException;
import com.shamsprinting.image.ImageKitService;
import com.shamsprinting.product.dto.*;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private static final Logger log = LoggerFactory.getLogger(AdminProductController.class);

    private final ProductService productService;
    private final ImageKitService imageKitService;

    public AdminProductController(ProductService productService, ImageKitService imageKitService) {
        this.productService = productService;
        this.imageKitService = imageKitService;
    }

    @GetMapping
    public List<ProductAdminDto> list() {
        return productService.listAdmin();
    }

    @GetMapping("/{id}")
    public ProductAdminDto getById(@PathVariable UUID id) {
        return productService.getAdmin(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductAdminDto create(@Valid @RequestBody ProductUpsertRequest request) {
        return productService.create(request);
    }

    @PutMapping("/{id}")
    public ProductAdminDto update(@PathVariable UUID id, @Valid @RequestBody ProductUpsertRequest request) {
        return productService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public ProductAdminDto setStatus(@PathVariable UUID id, @Valid @RequestBody StatusUpdateRequest request) {
        return productService.setStatus(id, request.getIsActive());
    }

    @PatchMapping("/{id}/featured")
    public ProductAdminDto setFeatured(@PathVariable UUID id, @Valid @RequestBody FeaturedUpdateRequest request) {
        return productService.setFeatured(id, request.getIsFeatured());
    }

    @PatchMapping("/reorder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ReorderRequest request) {
        productService.reorder(request.getItems());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        productService.delete(id);
    }

    @PostMapping(value = "/{productId}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public List<ProductImageDto> uploadImages(@PathVariable UUID productId,
                                               @RequestParam("files") List<MultipartFile> files) {
        return productService.uploadImages(productId, files);
    }

    @PatchMapping("/{productId}/images/{imageId}/main")
    public List<ProductImageDto> setMainImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        return productService.setMainImage(productId, imageId);
    }

    @PatchMapping("/{productId}/images/reorder")
    public List<ProductImageDto> reorderImages(@PathVariable UUID productId,
                                                @Valid @RequestBody ReorderRequest request) {
        return productService.reorderImages(productId, request.getItems());
    }

    @DeleteMapping("/{productId}/images/{imageId}")
    public List<ProductImageDto> deleteImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        ProductImageDeleteResult result = productService.deleteImageRecord(productId, imageId);
        try {
            imageKitService.delete(result.imagekitFileId());
        } catch (ImageUploadException ex) {
            log.warn("Failed to delete orphaned ImageKit asset {} for product {} after DB deletion succeeded",
                    result.imagekitFileId(), productId, ex);
        }
        return result.images();
    }
}
```

- [ ] **Step 6: Run and confirm the new tests pass, then run the full suite**

Run: `mvn -q test -Dtest=AdminProductControllerTest`
Expected: PASS.

Run: `mvn -q test`
Expected: PASS, real total noted.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/product/AdminProductController.java backend/src/test/java/com/shamsprinting/product/AdminProductControllerTest.java
git commit -m "feat(backend): add product image admin endpoints"
```

---

## Task 6: Category image upload/delete

Same "never delete before the DB write commits" pattern as Task 4/5, simplified: a category has at most one image, so this is upload-replaces-old / delete-clears, each a single DB write. The service returns the old `fileId` (if any) for the controller to delete *after* the service call returns — exactly the Task 4/5 split, applied here too, for the same reason (keep the external delete off the transactional method's own call stack).

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/category/dto/CategoryImageUpdateResult.java`
- Modify: `backend/src/main/java/com/shamsprinting/category/CategoryService.java` (add `uploadImage`/`deleteImage`)
- Modify: `backend/src/main/java/com/shamsprinting/category/AdminCategoryController.java` (add 2 endpoints)
- Test: `backend/src/test/java/com/shamsprinting/category/CategoryServiceTest.java` (append tests)
- Test: `backend/src/test/java/com/shamsprinting/category/AdminCategoryControllerTest.java` (append tests)

**Interfaces:**
- Consumes: `ImageKitService`/`ImageValidation` (Task 1).
- Produces: `POST /api/admin/categories/{id}/image` (multipart, field `file`), `DELETE /api/admin/categories/{id}/image`.

- [ ] **Step 1: Create the result DTO**

```java
package com.shamsprinting.category.dto;

public record CategoryImageUpdateResult(CategoryAdminDto category, String previousFileId) {
}
```

- [ ] **Step 2: Write the failing service tests (append to `CategoryServiceTest`)**

Add `@Mock private com.shamsprinting.image.ImageKitService imageKitService;` and change `setUp()`'s construction to `service = new CategoryService(categoryRepository, productRepository, imageKitService);`.

```java
    @Test
    void uploadImage_savesNewImageAndReturnsPreviousFileIdForCleanup() {
        UUID id = UUID.randomUUID();
        Category category = Category.builder().id(id).imagePublicId("old-file-id").build();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(category));
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));
        when(imageKitService.upload(any(), eq("categories")))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/cat.jpg", "new-file-id"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "cat.jpg", "image/jpeg", new byte[]{1});

        var result = service.uploadImage(id, file);

        assertThat(result.category().imageUrl()).isEqualTo("https://ik.imagekit.io/demo/cat.jpg");
        assertThat(result.previousFileId()).isEqualTo("old-file-id");
        assertThat(category.getImagePublicId()).isEqualTo("new-file-id");
    }

    @Test
    void uploadImage_withNoExistingImage_returnsNullPreviousFileId() {
        UUID id = UUID.randomUUID();
        Category category = Category.builder().id(id).imagePublicId(null).build();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(category));
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));
        when(imageKitService.upload(any(), any()))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/cat2.jpg", "file-id"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "cat2.jpg", "image/jpeg", new byte[]{1});

        var result = service.uploadImage(id, file);

        assertThat(result.previousFileId()).isNull();
    }

    @Test
    void deleteImage_clearsFieldsAndReturnsOldFileId() {
        UUID id = UUID.randomUUID();
        Category category = Category.builder().id(id).imageUrl("https://ik.imagekit.io/demo/old.jpg").imagePublicId("old-file-id").build();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(category));
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        var result = service.deleteImage(id);

        assertThat(result.previousFileId()).isEqualTo("old-file-id");
        assertThat(category.getImageUrl()).isNull();
        assertThat(category.getImagePublicId()).isNull();
        verifyNoInteractions(imageKitService);
    }
```

Add `static org.mockito.Mockito.verifyNoInteractions` and `static org.mockito.ArgumentMatchers.eq` imports if not already present.

- [ ] **Step 3: Run and confirm they fail**

Run: `mvn -q test -Dtest=CategoryServiceTest`
Expected: FAIL — `uploadImage`/`deleteImage` don't exist; constructor arity mismatch.

- [ ] **Step 4: Add the methods to `CategoryService`**

Change the constructor to accept `ImageKitService`:

```java
    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;
    private final com.shamsprinting.image.ImageKitService imageKitService;

    public CategoryService(CategoryRepository categoryRepository, ProductRepository productRepository,
                            com.shamsprinting.image.ImageKitService imageKitService) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
        this.imageKitService = imageKitService;
    }
```

Add these two methods (anywhere after `delete(UUID id)` and before the private `findOrThrow`):

```java
    @Transactional
    public com.shamsprinting.category.dto.CategoryImageUpdateResult uploadImage(UUID id, org.springframework.web.multipart.MultipartFile file) {
        com.shamsprinting.image.ImageValidation.validate(file);
        Category category = findOrThrow(id);
        String previousFileId = category.getImagePublicId();
        com.shamsprinting.image.dto.ImageKitUploadResult uploaded = imageKitService.upload(file, "categories");
        category.setImageUrl(uploaded.url());
        category.setImagePublicId(uploaded.fileId());
        CategoryAdminDto dto = CategoryMapper.toAdminDto(categoryRepository.save(category));
        return new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, previousFileId);
    }

    @Transactional
    public com.shamsprinting.category.dto.CategoryImageUpdateResult deleteImage(UUID id) {
        Category category = findOrThrow(id);
        String previousFileId = category.getImagePublicId();
        category.setImageUrl(null);
        category.setImagePublicId(null);
        CategoryAdminDto dto = CategoryMapper.toAdminDto(categoryRepository.save(category));
        return new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, previousFileId);
    }
```

(Fully-qualified names used above only to avoid ambiguity in this diff snippet — feel free to add proper top-of-file imports instead: `com.shamsprinting.category.dto.CategoryImageUpdateResult`, `com.shamsprinting.image.ImageKitService`, `com.shamsprinting.image.ImageValidation`, `com.shamsprinting.image.dto.ImageKitUploadResult`, `org.springframework.web.multipart.MultipartFile`.)

- [ ] **Step 5: Run and confirm `CategoryServiceTest` passes**

Run: `mvn -q test -Dtest=CategoryServiceTest`
Expected: PASS.

- [ ] **Step 6: Write the failing controller tests (append to `AdminCategoryControllerTest`)**

Add `@MockBean private com.shamsprinting.image.ImageKitService imageKitService;` to the test class.

```java
    @Test
    void uploadImage_callsServiceThenDeletesPreviousImageIfAny() throws Exception {
        UUID id = UUID.randomUUID();
        CategoryAdminDto dto = new CategoryAdminDto(id, "فئة", "Category", null, null,
                "https://ik.imagekit.io/demo/new.jpg", true, 0, Instant.now(), Instant.now());
        when(categoryService.uploadImage(eq(id), any()))
                .thenReturn(new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, "old-file-id"));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "new.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/categories/" + id + "/image").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value("https://ik.imagekit.io/demo/new.jpg"));

        verify(imageKitService).delete("old-file-id");
    }

    @Test
    void uploadImage_withNoPreviousImage_doesNotCallDelete() throws Exception {
        UUID id = UUID.randomUUID();
        CategoryAdminDto dto = new CategoryAdminDto(id, "فئة", "Category", null, null,
                "https://ik.imagekit.io/demo/new.jpg", true, 0, Instant.now(), Instant.now());
        when(categoryService.uploadImage(eq(id), any()))
                .thenReturn(new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, null));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "new.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/categories/" + id + "/image").file(file))
                .andExpect(status().isOk());

        verifyNoInteractions(imageKitService);
    }

    @Test
    void deleteImage_callsServiceThenImageKitDelete() throws Exception {
        UUID id = UUID.randomUUID();
        CategoryAdminDto dto = new CategoryAdminDto(id, "فئة", "Category", null, null, null, true, 0, Instant.now(), Instant.now());
        when(categoryService.deleteImage(id))
                .thenReturn(new com.shamsprinting.category.dto.CategoryImageUpdateResult(dto, "old-file-id"));

        mockMvc.perform(delete("/api/admin/categories/" + id + "/image"))
                .andExpect(status().isOk());

        verify(imageKitService).delete("old-file-id");
    }
```

Add `static org.mockito.Mockito.verify`, `static org.mockito.Mockito.verifyNoInteractions`, `static org.mockito.ArgumentMatchers.eq`, `static org.mockito.ArgumentMatchers.any`, `java.time.Instant` imports if not already present.

- [ ] **Step 7: Run and confirm they fail**

Run: `mvn -q test -Dtest=AdminCategoryControllerTest`
Expected: FAIL — the 2 new endpoints don't exist yet.

- [ ] **Step 8: Add the endpoints to `AdminCategoryController`**

Add the `ImageKitService` dependency, a logger, and these 2 methods:

```java
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AdminCategoryController.class);

    private final com.shamsprinting.image.ImageKitService imageKitService;
```

(add `imageKitService` as a second constructor parameter, assigned in the constructor body alongside the existing `categoryService` assignment)

```java
    @PostMapping(value = "/{id}/image", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public CategoryAdminDto uploadImage(@PathVariable UUID id,
                                         @RequestParam("file") org.springframework.web.multipart.MultipartFile file) {
        var result = categoryService.uploadImage(id, file);
        deleteOldImageIfPresent(result.previousFileId());
        return result.category();
    }

    @DeleteMapping("/{id}/image")
    public CategoryAdminDto deleteImage(@PathVariable UUID id) {
        var result = categoryService.deleteImage(id);
        deleteOldImageIfPresent(result.previousFileId());
        return result.category();
    }

    private void deleteOldImageIfPresent(String fileId) {
        if (fileId == null) {
            return;
        }
        try {
            imageKitService.delete(fileId);
        } catch (com.shamsprinting.common.ImageUploadException ex) {
            log.warn("Failed to delete superseded/removed ImageKit asset {}", fileId, ex);
        }
    }
```

- [ ] **Step 9: Run and confirm the new tests pass, then run the full suite**

Run: `mvn -q test -Dtest=AdminCategoryControllerTest`
Expected: PASS.

Run: `mvn -q test`
Expected: PASS, real total noted.

- [ ] **Step 10: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/category backend/src/test/java/com/shamsprinting/category
git commit -m "feat(backend): add category image upload/delete endpoints"
```

---

## Task 7: Website Settings hero/about image upload

Same pattern as Task 6, applied to two fields (`heroImageUrl`/`heroImagePublicId` and `aboutImageUrl`/`aboutImagePublicId`) on the single `WebsiteSettings` row.

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/settings/dto/SettingsImageUpdateResult.java`
- Modify: `backend/src/main/java/com/shamsprinting/settings/SiteSettingsService.java` (add `uploadHeroImage`/`uploadAboutImage`)
- Modify: `backend/src/main/java/com/shamsprinting/settings/AdminSiteSettingsController.java` (add 2 endpoints)
- Test: `backend/src/test/java/com/shamsprinting/settings/SiteSettingsServiceTest.java` (append tests)
- Test: `backend/src/test/java/com/shamsprinting/settings/AdminSiteSettingsControllerTest.java` (append tests)

**Interfaces:**
- Consumes: `ImageKitService`/`ImageValidation` (Task 1).
- Produces: `POST /api/admin/site-settings/hero-image` (multipart, field `file`), `POST /api/admin/site-settings/about-image` (multipart, field `file`).

- [ ] **Step 1: Create the result DTO**

```java
package com.shamsprinting.settings.dto;

public record SettingsImageUpdateResult(SiteSettingsAdminDto settings, String previousFileId) {
}
```

- [ ] **Step 2: Write the failing service tests (append to `SiteSettingsServiceTest`)**

Add `@Mock private com.shamsprinting.image.ImageKitService imageKitService;` and update `setUp()`'s construction to `service = new SiteSettingsService(websiteSettingsRepository, whyChooseUsItemRepository, imageKitService);`.

```java
    @Test
    void uploadHeroImage_savesNewImageAndReturnsPreviousFileId() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).heroImagePublicId("old-hero-file").build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));
        when(websiteSettingsRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of());
        when(imageKitService.upload(any(), eq("settings")))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/hero.jpg", "new-hero-file"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "hero.jpg", "image/jpeg", new byte[]{1});

        var result = service.uploadHeroImage(file);

        assertThat(result.settings().heroImageUrl()).isEqualTo("https://ik.imagekit.io/demo/hero.jpg");
        assertThat(result.previousFileId()).isEqualTo("old-hero-file");
    }

    @Test
    void uploadAboutImage_savesNewImageAndReturnsPreviousFileId() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).aboutImagePublicId("old-about-file").build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));
        when(websiteSettingsRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of());
        when(imageKitService.upload(any(), eq("settings")))
                .thenReturn(new com.shamsprinting.image.dto.ImageKitUploadResult("https://ik.imagekit.io/demo/about.jpg", "new-about-file"));

        org.springframework.mock.web.MockMultipartFile file =
                new org.springframework.mock.web.MockMultipartFile("file", "about.jpg", "image/jpeg", new byte[]{1});

        var result = service.uploadAboutImage(file);

        assertThat(result.settings().aboutImageUrl()).isEqualTo("https://ik.imagekit.io/demo/about.jpg");
        assertThat(result.previousFileId()).isEqualTo("old-about-file");
    }
```

Add `static org.mockito.ArgumentMatchers.eq` import if not already present.

- [ ] **Step 3: Run and confirm they fail**

Run: `mvn -q test -Dtest=SiteSettingsServiceTest`
Expected: FAIL.

- [ ] **Step 4: Add the methods to `SiteSettingsService`**

Change the constructor to accept `ImageKitService` (third parameter), storing it in a new `private final` field, same pattern as Task 6 Step 4. Add:

```java
    @Transactional
    public com.shamsprinting.settings.dto.SettingsImageUpdateResult uploadHeroImage(org.springframework.web.multipart.MultipartFile file) {
        com.shamsprinting.image.ImageValidation.validate(file);
        WebsiteSettings settings = loadSettings();
        String previousFileId = settings.getHeroImagePublicId();
        com.shamsprinting.image.dto.ImageKitUploadResult uploaded = imageKitService.upload(file, "settings");
        settings.setHeroImageUrl(uploaded.url());
        settings.setHeroImagePublicId(uploaded.fileId());
        websiteSettingsRepository.save(settings);
        SiteSettingsAdminDto dto = SiteSettingsMapper.toAdminDto(settings, whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc());
        return new com.shamsprinting.settings.dto.SettingsImageUpdateResult(dto, previousFileId);
    }

    @Transactional
    public com.shamsprinting.settings.dto.SettingsImageUpdateResult uploadAboutImage(org.springframework.web.multipart.MultipartFile file) {
        com.shamsprinting.image.ImageValidation.validate(file);
        WebsiteSettings settings = loadSettings();
        String previousFileId = settings.getAboutImagePublicId();
        com.shamsprinting.image.dto.ImageKitUploadResult uploaded = imageKitService.upload(file, "settings");
        settings.setAboutImageUrl(uploaded.url());
        settings.setAboutImagePublicId(uploaded.fileId());
        websiteSettingsRepository.save(settings);
        SiteSettingsAdminDto dto = SiteSettingsMapper.toAdminDto(settings, whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc());
        return new com.shamsprinting.settings.dto.SettingsImageUpdateResult(dto, previousFileId);
    }
```

- [ ] **Step 5: Run and confirm `SiteSettingsServiceTest` passes**

Run: `mvn -q test -Dtest=SiteSettingsServiceTest`
Expected: PASS.

- [ ] **Step 6: Write the failing controller tests (append to `AdminSiteSettingsControllerTest`)**

Add `@MockBean private com.shamsprinting.image.ImageKitService imageKitService;`.

```java
    @Test
    void uploadHeroImage_callsServiceThenDeletesPreviousImageIfAny() throws Exception {
        SiteSettingsAdminDto dto = new SiteSettingsAdminDto(
                null, null, null, null, null, null, "https://ik.imagekit.io/demo/hero.jpg", null, null, null, null, null,
                List.of(), null, null, null, null, null, null, null, null, null, Instant.now());
        when(siteSettingsService.uploadHeroImage(any()))
                .thenReturn(new com.shamsprinting.settings.dto.SettingsImageUpdateResult(dto, "old-hero-file"));

        org.springframework.mock.web.MockMultipartFile file = new org.springframework.mock.web.MockMultipartFile(
                "file", "hero.jpg", "image/jpeg", new byte[]{1, 2, 3});

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .multipart("/api/admin/site-settings/hero-image").file(file))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heroImageUrl").value("https://ik.imagekit.io/demo/hero.jpg"));

        verify(imageKitService).delete("old-hero-file");
    }
```

Add `static org.mockito.Mockito.verify`, `static org.mockito.ArgumentMatchers.any`, `java.time.Instant`, `java.util.List` imports if not already present.

- [ ] **Step 7: Run and confirm it fails**

Run: `mvn -q test -Dtest=AdminSiteSettingsControllerTest`
Expected: FAIL.

- [ ] **Step 8: Add the endpoints to `AdminSiteSettingsController`**

Same shape as Task 6 Step 8: inject `ImageKitService`, add a logger, and:

```java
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
        } catch (com.shamsprinting.common.ImageUploadException ex) {
            log.warn("Failed to delete superseded ImageKit asset {}", fileId, ex);
        }
    }
```

- [ ] **Step 9: Run and confirm the new test passes, then run the full suite**

Run: `mvn -q test -Dtest=AdminSiteSettingsControllerTest`
Expected: PASS.

Run: `mvn -q test`
Expected: PASS, real total noted.

- [ ] **Step 10: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/settings backend/src/test/java/com/shamsprinting/settings
git commit -m "feat(backend): add website-settings hero/about image upload endpoints"
```

---

## Task 8: Final verification against real ImageKit + real data, and documentation

**Files:**
- Modify: `README.md` (add an ImageKit section, remove/replace any Cloudinary mention)

**Interfaces:**
- Consumes: everything built in Tasks 1–7.
- Produces: a verified, documented feature.

- [ ] **Step 1: Run the full automated suite from a clean state**

Run (from `backend/`): `mvn clean test`
Expected: `BUILD SUCCESS`; note the real total test count from the Maven summary / `target/surefire-reports/*.txt`.

- [ ] **Step 2: Live end-to-end verification against the real ImageKit account and real Postgres**

Start the app (`mvn spring-boot:run`, background), log in as the bootstrap admin, and run this sequence with real `curl` calls (use the token from login for every admin call below):

1. Create a category, then `POST /api/admin/categories/{id}/image` with a real small JPEG/PNG file → expect 200 with a real `https://ik.imagekit.io/...` URL in the response.
2. Create a product under that category, then `POST /api/admin/products/{id}/images` with 2 real image files in one request → expect 200 with 2 entries, the first `isMain: true`.
3. `GET /api/products/{id}` (public, no auth) → expect 200 with both image URLs in `imageUrls`.
4. `GET /api/categories/{categoryId}/products` (public) and confirm the product's... actually this endpoint returns `ProductPublicSummaryDto` — confirm `mainImageUrl` is the real URL, not null.
5. `PATCH /api/admin/products/{id}/images/{secondImageId}/main` → expect 200, the second image now `isMain: true`, the first `false`.
6. `DELETE /api/admin/products/{id}/images/{firstImageId}` → expect 200; confirm in the ImageKit dashboard that the deleted file's asset is gone from the Media Library (manual check, note it in the report).
7. `POST /api/admin/site-settings/hero-image` with a real file → expect 200 with a real URL; `GET /api/site-settings` (public) → confirm the same URL appears.
8. Upload a second category image to the same category (replace) → expect 200 with the new URL, and confirm in the ImageKit dashboard that the *old* category image asset is gone.
9. Try uploading a `.txt` file renamed to `.jpg` with content-type forced to `text/plain` to any image endpoint → expect 415. Try a file larger than 5 MB → expect 413.
10. Clean up: delete the test product, category, and reset the hero image field if you don't want it to persist (optional — this is dev data, not production content).

Stop the background server afterward.

- [ ] **Step 3: Update `README.md`**

Add a new section (after the existing "Auth design note" section) and remove any remaining Cloudinary reference from the "Known limitations" list:

```markdown
## Image storage (ImageKit)
Images (category photos, product photos, hero/about images) are uploaded by the browser to this backend, which re-uploads them to ImageKit using a private server-side API key and stores only the returned `url` and `fileId` in PostgreSQL — the file bytes are never stored in the database. ImageKit credentials live only in `backend/.env` (`IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_URL_ENDPOINT`) and are never exposed to the frontend or returned in any API response. Only `IMAGEKIT_PRIVATE_KEY` is strictly required for the backend to function; the other two are stored for future frontend use (e.g. building transformation URLs) but aren't used by any backend code yet.

Accepted file types: JPEG, PNG, WebP. Max size: 5 MB per file. Oversized or wrong-type uploads return `413`/`415` before any network call to ImageKit.

**Cleanup trade-off:** uploads happen before the database write; deletes of a now-superseded or removed image happen after it. If an upload succeeds but the following database write fails, the new asset is orphaned in ImageKit (harmless, unreferenced — not retried automatically). If a delete call to ImageKit fails after the database write already succeeded, the failure is logged server-side and the request still succeeds — the asset becomes an orphan in ImageKit (unreferenced in the database and not retried automatically, same as the upload-success-then-db-fail case). Both are candidates for a periodic cleanup job if they prove to accumulate in practice.
```

Update the existing Cloudinary bullet in "Known limitations / pending user input" to remove it (ImageKit replaced it and is now configured).

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "docs: document ImageKit image integration"
```

