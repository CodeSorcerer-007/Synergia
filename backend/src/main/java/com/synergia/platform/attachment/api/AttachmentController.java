package com.synergia.platform.attachment.api;

import com.synergia.platform.attachment.service.AttachmentService;
import com.synergia.platform.attachment.service.AttachmentService.AttachmentResponse;
import com.synergia.platform.attachment.service.AttachmentService.DownloadAccessResponse;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1")
public class AttachmentController {

    private final AttachmentService attachmentService;

    public AttachmentController(AttachmentService attachmentService) {
        this.attachmentService = attachmentService;
    }

    @PostMapping(value = "/workspaces/{workspaceId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AttachmentResponse> uploadToWorkspace(
        @PathVariable UUID workspaceId,
        @RequestParam("file") MultipartFile file
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(attachmentService.uploadToWorkspace(workspaceId, user, file));
    }

    @GetMapping("/workspaces/{workspaceId}/attachments")
    public List<AttachmentResponse> listWorkspaceAttachments(@PathVariable UUID workspaceId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return attachmentService.listWorkspaceAttachments(workspaceId, user);
    }

    @GetMapping("/attachments/{attachmentId}/download-access")
    public DownloadAccessResponse downloadAccess(@PathVariable UUID attachmentId) {
        var user = SynergiaUserPrincipal.currentRequired();
        return attachmentService.resolveDownloadAccess(attachmentId, user);
    }

    @GetMapping("/attachments/{attachmentId}/download")
    public ResponseEntity<?> download(@PathVariable UUID attachmentId) {
        var user = SynergiaUserPrincipal.currentRequired();
        var payload = attachmentService.prepareDownload(attachmentId, user);
        if (payload.signedUrl() != null) {
            return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(payload.signedUrl())).build();
        }
        ContentDisposition disposition = ContentDisposition.attachment()
            .filename(payload.attachment().getDisplayFilename())
            .build();
        return ResponseEntity.ok()
            .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
            .header("X-Content-Type-Options", "nosniff")
            .contentType(MediaType.parseMediaType(payload.attachment().getMimeType()))
            .contentLength(payload.attachment().getSizeBytes())
            .body(new InputStreamResource(payload.stream()));
    }

    @DeleteMapping("/workspaces/{workspaceId}/attachments/{attachmentId}")
    public ResponseEntity<Void> delete(
        @PathVariable UUID workspaceId,
        @PathVariable UUID attachmentId
    ) {
        var user = SynergiaUserPrincipal.currentRequired();
        attachmentService.deleteWorkspaceAttachment(workspaceId, attachmentId, user);
        return ResponseEntity.noContent().build();
    }
}
