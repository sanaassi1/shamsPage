package com.shamsprinting.common;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/__probe")
class ExceptionProbeController {

    @GetMapping("/not-found")
    public void notFound() {
        throw new ResourceNotFoundException("thing not found");
    }

    @GetMapping("/conflict")
    public void conflict() {
        throw new ConflictException("cannot do that");
    }

    @PostMapping("/validate")
    public void validate(@Valid @RequestBody ProbeRequest request) {
    }

    @Getter
    @Setter
    static class ProbeRequest {
        @NotBlank
        private String name;
    }
}
