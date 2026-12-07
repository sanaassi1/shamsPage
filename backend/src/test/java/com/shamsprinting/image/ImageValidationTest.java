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
