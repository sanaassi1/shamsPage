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
