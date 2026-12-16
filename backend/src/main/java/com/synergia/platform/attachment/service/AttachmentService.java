package com.synergia.platform.attachment.service;

import com.synergia.platform.attachment.domain.Attachment;
import com.synergia.platform.attachment.repository.AttachmentRepository;
import com.synergia.platform.common.audit.AuditService;
import com.synergia.platform.common.config.AppProperties;
import com.synergia.platform.common.exception.BadRequestException;
import com.synergia.platform.common.exception.ForbiddenActionException;
import com.synergia.platform.common.exception.ResourceNotFoundException;
import com.synergia.platform.common.security.SynergiaUserPrincipal;
import com.synergia.platform.common.storage.FileStorageAdapter;
import com.synergia.platform.user.domain.UserProfile;
import com.synergia.platform.user.repository.UserProfileRepository;
import com.synergia.platform.workspace.service.WorkspaceAccessGuard;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.YearMonth;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AttachmentService {

    private static final Logger log = LoggerFactory.getLogger(AttachmentService.class);

    private static final Map<String, Set<String>> EXTENSION_ALLOWED_MIMES = Map.ofEntries(
        Map.entry("pdf", Set.of("application/pdf")),
        Map.entry("txt", Set.of("text/plain")),
        Map.entry("md", Set.of("text/markdown", "text/plain")),
        Map.entry("csv", Set.of("text/csv", "text/plain", "application/vnd.ms-excel")),
        Map.entry("json", Set.of("application/json", "text/plain")),
        Map.entry("png", Set.of("image/png")),
        Map.entry("jpg", Set.of("image/jpeg")),
        Map.entry("jpeg", Set.of("image/jpeg")),
        Map.entry("webp", Set.of("image/webp")),
        Map.entry("zip", Set.of("application/zip", "application/x-zip-compressed")),
        Map.entry("docx", Set.of("application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/zip")),
        Map.entry("xlsx", Set.of("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/zip"))
    );

    private static final Map<String, String> CANONICAL_MIME_BY_EXTENSION = Map.ofEntries(
        Map.entry("pdf", "application/pdf"),
        Map.entry("txt", "text/plain"),
        Map.entry("md", "text/markdown"),
        Map.entry("csv", "text/csv"),
        Map.entry("json", "application/json"),
        Map.entry("png", "image/png"),
        Map.entry("jpg", "image/jpeg"),
        Map.entry("jpeg", "image/jpeg"),
        Map.entry("webp", "image/webp"),
        Map.entry("zip", "application/zip"),
        Map.entry("docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
        Map.entry("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    );

    public record AttachmentResponse(
        UUID id,
        String displayFilename,
        String mimeType,
        long sizeBytes,
        String sha256,
        String storageProvider,
        UUID uploaderId,
        String uploaderDisplayName,
        String resourceType,
        UUID resourceId,
        Instant createdAt
    ) {}

    private final AttachmentRepository attachmentRepository;
    private final FileStorageAdapter storageAdapter;
    private final WorkspaceAccessGuard workspaceAccessGuard;
    private final UserProfileRepository profileRepository;
    private final AppProperties properties;
    private final AuditService auditService;

    public AttachmentService(
        AttachmentRepository attachmentRepository,
        FileStorageAdapter storageAdapter,
        WorkspaceAccessGuard workspaceAccessGuard,
        UserProfileRepository profileRepository,
        AppProperties properties,
        AuditService auditService
    ) {
        this.attachmentRepository = attachmentRepository;
        this.storageAdapter = storageAdapter;
        this.workspaceAccessGuard = workspaceAccessGuard;
        this.profileRepository = profileRepository;
        this.properties = properties;
        this.auditService = auditService;
    }

    @Transactional
    public AttachmentResponse uploadToWorkspace(UUID workspaceId, SynergiaUserPrincipal actor, MultipartFile file) {
        workspaceAccessGuard.requireCollaborationWrite(workspaceId, actor);
        return uploadInternal("WORKSPACE", workspaceId, "WORKSPACE", actor.userId(), file);
    }

    @Transactional(readOnly = true)
    public List<AttachmentResponse> listWorkspaceAttachments(UUID workspaceId, SynergiaUserPrincipal actor) {
        var ctx = workspaceAccessGuard.requireReadAccess(workspaceId, actor);
        boolean maskBlind = ctx.challenge().isBlindEvaluation() && ctx.isEvaluator();
        List<Attachment> list = attachmentRepository.findByResourceTypeAndResourceIdOrderByCreatedAtDesc("WORKSPACE", workspaceId);
        Map<UUID, UserProfile> profiles = (list.isEmpty() || maskBlind) ? Map.of() :
            profileRepository.findByUserIdIn(list.stream().map(a -> a.getUploaderId()).distinct().toList())
                .stream().collect(Collectors.toMap(p -> p.getUserId(), Function.identity()));
        return list.stream().map(a -> toDto(a, maskBlind ? null : profiles.get(a.getUploaderId()), maskBlind)).toList();
    }

    public record DownloadPayload(Attachment attachment, InputStream stream, String signedUrl) {}

    public record DownloadAccessResponse(String mode, String signedUrl, String filename) {}

    @Transactional(readOnly = true)
    public DownloadPayload prepareDownload(UUID attachmentId, SynergiaUserPrincipal actor) {
        Attachment attachment = authorizeAndLoadAttachment(attachmentId, actor);
        var signed = storageAdapter.createSignedDownloadUrl(attachment.getStorageKey(), attachment.getDisplayFilename());
        if (signed.isPresent()) {
            return new DownloadPayload(attachment, null, signed.get());
        }
        return new DownloadPayload(attachment, storageAdapter.openStream(attachment.getStorageKey()), null);
    }

    @Transactional(readOnly = true)
    public DownloadAccessResponse resolveDownloadAccess(UUID attachmentId, SynergiaUserPrincipal actor) {
        Attachment attachment = authorizeAndLoadAttachment(attachmentId, actor);
        var signed = storageAdapter.createSignedDownloadUrl(attachment.getStorageKey(), attachment.getDisplayFilename());
        if (signed.isPresent()) {
            return new DownloadAccessResponse("SIGNED_URL", signed.get(), attachment.getDisplayFilename());
        }
        return new DownloadAccessResponse("STREAM", null, attachment.getDisplayFilename());
    }

    private Attachment authorizeAndLoadAttachment(UUID attachmentId, SynergiaUserPrincipal actor) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
            .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));

        if ("WORKSPACE".equals(attachment.getResourceType())) {
            workspaceAccessGuard.requireReadAccess(attachment.getResourceId(), actor);
        } else if (!"PUBLIC".equals(attachment.getVisibility()) && !attachment.getUploaderId().equals(actor.userId()) && !actor.isAdmin()) {
            throw new ForbiddenActionException("You do not have permission to download this attachment.");
        }
        return attachment;
    }

    @Transactional
    public void deleteWorkspaceAttachment(UUID workspaceId, UUID attachmentId, SynergiaUserPrincipal actor) {
        var ctx = workspaceAccessGuard.requireCollaborationWrite(workspaceId, actor);
        Attachment attachment = attachmentRepository.findById(attachmentId)
            .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
        if (!"WORKSPACE".equals(attachment.getResourceType()) || !attachment.getResourceId().equals(workspaceId)) {
            throw new ResourceNotFoundException("Attachment not found in this workspace.");
        }
        if (!attachment.getUploaderId().equals(actor.userId()) && !"TEAM_LEAD".equals(ctx.workspaceRole())) {
            throw new ForbiddenActionException("Only the uploader or team lead can remove this file.");
        }
        String storageKey = attachment.getStorageKey();
        attachmentRepository.delete(attachment);
        auditService.record("ATTACHMENT_DELETED", "WORKSPACE", workspaceId, Map.of("attachmentId", attachmentId.toString()));
        deleteStorageAfterCommit(storageKey);
    }

    private AttachmentResponse uploadInternal(
        String resourceType,
        UUID resourceId,
        String visibility,
        UUID uploaderId,
        MultipartFile file
    ) {
        if (!storageAdapter.isEnabled()) {
            throw new com.synergia.platform.common.exception.ApiException(
                org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,
                "STORAGE_NOT_CONFIGURED",
                "Binary uploads are disabled because persistent storage is not configured."
            );
        }
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("EMPTY_FILE", "Please select a non-empty file to upload.");
        }

        long maxBytes = properties.storage() != null ? properties.storage().maxFileSizeBytes() : 10_485_760L;
        if (file.getSize() > maxBytes) {
            throw new BadRequestException("FILE_TOO_LARGE", "File exceeds maximum allowed size of " + (maxBytes / (1024 * 1024)) + " MB.");
        }

        String safeDisplayName = sanitizeFilename(file.getOriginalFilename());
        String ext = extractExtension(safeDisplayName);
        Set<String> expectedMimes = EXTENSION_ALLOWED_MIMES.get(ext);
        if (expectedMimes == null) {
            throw new BadRequestException("UNSUPPORTED_FILE_TYPE", "File extension '." + ext + "' is not permitted.");
        }

        String contentType = file.getContentType();
        String clientMime = contentType != null ? contentType.split(";")[0].trim().toLowerCase(Locale.ROOT) : "";
        if (!clientMime.isBlank() && !"application/octet-stream".equals(clientMime) && !expectedMimes.contains(clientMime)) {
            throw new BadRequestException(
                "UNSUPPORTED_MIME_TYPE",
                "File MIME type '" + clientMime + "' does not match extension '." + ext + "'."
            );
        }
        String canonicalMime = CANONICAL_MIME_BY_EXTENSION.get(ext);

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BadRequestException("READ_ERROR", "Unable to read uploaded file.");
        }
        validateMagicSignature(ext, bytes);

        UUID id = UUID.randomUUID();
        YearMonth ym = YearMonth.now();
        String objectKey = String.format("uploads/%04d/%02d/%s.%s", ym.getYear(), ym.getMonthValue(), id, ext);

        var stored = storageAdapter.store(objectKey, canonicalMime, bytes.length, new ByteArrayInputStream(bytes));
        cleanupUploadedBlobOnRollback(stored.storageKey());

        Attachment entity = new Attachment(
            id,
            stored.storageKey(),
            stored.provider(),
            safeDisplayName,
            canonicalMime,
            stored.sizeBytes(),
            stored.sha256(),
            uploaderId,
            resourceType,
            resourceId,
            visibility
        );
        attachmentRepository.save(entity);
        auditService.record("ATTACHMENT_UPLOADED", resourceType, resourceId,
            Map.of("attachmentId", id.toString(), "sizeBytes", stored.sizeBytes(), "mimeType", canonicalMime));

        UserProfile uploader = profileRepository.findById(uploaderId).orElse(null);
        return toDto(entity, uploader, false);
    }

    private void validateMagicSignature(String ext, byte[] bytes) {
        if (Set.of("txt", "md", "csv", "json").contains(ext)) {
            validateTextPayload(ext, bytes);
            return;
        }
        if (bytes.length < 4) {
            throw new BadRequestException("INVALID_FILE_CONTENT", "File content is invalid or corrupted.");
        }
        switch (ext) {
            case "pdf" -> {
                if (!(bytes[0] == '%' && bytes[1] == 'P' && bytes[2] == 'D' && bytes[3] == 'F')) {
                    throw new BadRequestException("INVALID_FILE_SIGNATURE", "File content does not match PDF signature.");
                }
            }
            case "png" -> {
                if (!(bytes[0] == (byte) 0x89 && bytes[1] == 'P' && bytes[2] == 'N' && bytes[3] == 'G')) {
                    throw new BadRequestException("INVALID_FILE_SIGNATURE", "File content does not match PNG signature.");
                }
            }
            case "jpg", "jpeg" -> {
                if (!(bytes[0] == (byte) 0xFF && bytes[1] == (byte) 0xD8 && bytes[2] == (byte) 0xFF)) {
                    throw new BadRequestException("INVALID_FILE_SIGNATURE", "File content does not match JPEG signature.");
                }
            }
            case "zip", "docx", "xlsx" -> {
                if (!(bytes[0] == 'P' && bytes[1] == 'K')) {
                    throw new BadRequestException("INVALID_FILE_SIGNATURE", "File content does not match ZIP/Office signature.");
                }
            }
            case "webp" -> {
                boolean isRiff = bytes.length >= 12
                    && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F' && bytes[3] == 'F'
                    && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B' && bytes[11] == 'P';
                if (!isRiff) {
                    throw new BadRequestException("INVALID_FILE_SIGNATURE", "File content does not match WebP signature.");
                }
            }
            default -> throw new BadRequestException("UNSUPPORTED_FILE_TYPE", "Unsupported file signature check for '." + ext + "'.");
        }
    }

    private void validateTextPayload(String ext, byte[] bytes) {
        for (byte b : bytes) {
            if (b == 0) {
                throw new BadRequestException("INVALID_FILE_CONTENT", "Binary control bytes are not allowed in text files.");
            }
        }
        String text;
        try {
            text = StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(bytes))
                .toString();
        } catch (CharacterCodingException ex) {
            throw new BadRequestException("INVALID_FILE_CONTENT", "Text upload must be valid UTF-8.");
        }
        if ("json".equals(ext)) {
            String trimmed = text.stripLeading();
            if (trimmed.isEmpty() || ("{[".indexOf(trimmed.charAt(0)) < 0)) {
                throw new BadRequestException("INVALID_FILE_SIGNATURE", "JSON upload must contain a JSON object or array.");
            }
        }
    }

    private String sanitizeFilename(String original) {
        String name = original == null ? "attachment" : original.replace("\\", "/");
        int slash = name.lastIndexOf('/');
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        name = name.replaceAll("[^a-zA-Z0-9._\\- ]", "_").trim();
        if (name.isBlank()) name = "attachment";
        return name.length() > 180 ? name.substring(name.length() - 180) : name;
    }

    private String extractExtension(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) {
            return "";
        }
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private void deleteStorageAfterCommit(String storageKey) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    try {
                        storageAdapter.delete(storageKey);
                    } catch (Exception ex) {
                        log.warn("Failed deleting attachment object {} after commit: {}", storageKey, ex.getMessage());
                    }
                }
            });
        } else {
            storageAdapter.delete(storageKey);
        }
    }

    private void cleanupUploadedBlobOnRollback(String storageKey) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCompletion(int status) {
                    if (status != STATUS_COMMITTED) {
                        try {
                            storageAdapter.delete(storageKey);
                        } catch (Exception ex) {
                            log.warn("Failed cleaning up rolled-back attachment {}: {}", storageKey, ex.getMessage());
                        }
                    }
                }
            });
        }
    }

    private AttachmentResponse toDto(Attachment a, UserProfile p, boolean maskBlind) {
        return new AttachmentResponse(
            a.getId(),
            a.getDisplayFilename(),
            a.getMimeType(),
            a.getSizeBytes(),
            a.getSha256(),
            a.getStorageProvider(),
            maskBlind ? null : a.getUploaderId(),
            maskBlind ? "Team Participant" : (p != null ? p.getDisplayName() : "Member"),
            a.getResourceType(),
            a.getResourceId(),
            a.getCreatedAt()
        );
    }
}
