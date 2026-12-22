package com.workzen.ai.controller;

import java.io.IOException;
import java.util.List;

import com.workzen.ai.service.HrPolicyRagService;
import com.workzen.ai.service.HrPolicyRagService.AnswerResult;
import com.workzen.ai.service.HrPolicyRagService.IngestResult;
import com.workzen.ai.service.HrPolicyRagService.PolicySummary;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.ai.enabled", havingValue = "true")
public class HrPolicyAiController {

    private final HrPolicyRagService ragService;

    @PostMapping(value = "/policies/ingest", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ADMIN', 'HR_MANAGER')")
    public ResponseEntity<IngestResult> ingestPolicy(
            @RequestParam("file") MultipartFile file,
            @RequestParam(defaultValue = "ALL") String allowedRole,
            Authentication authentication) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please upload a non-empty PDF file");
        }
        String contentType = file.getContentType();
        if (contentType != null && !contentType.equalsIgnoreCase("application/pdf")) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Only PDF files are supported");
        }
        try {
            String uploadedBy = authentication == null ? "system" : authentication.getName();
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ragService.ingestPolicy(file, allowedRole, uploadedBy));
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY, e.getMessage());
        }
    }

    @GetMapping("/policies")
    public ResponseEntity<List<PolicySummary>> listPolicies(Authentication authentication) {
        return ResponseEntity.ok(ragService.listPolicies(extractRole(authentication)));
    }

    @GetMapping("/ask")
    public ResponseEntity<AnswerResult> askPolicy(
            @RequestParam String query,
            Authentication authentication) {
        if (query == null || query.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Query must not be blank");
        }
        return ResponseEntity.ok(ragService.askPolicy(query, extractRole(authentication)));
    }

    private String extractRole(Authentication authentication) {
        if (authentication == null) {
            return "EMPLOYEE";
        }
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .map(auth -> auth.startsWith("ROLE_") ? auth.substring(5) : auth)
                .findFirst()
                .orElse("EMPLOYEE");
    }
}
