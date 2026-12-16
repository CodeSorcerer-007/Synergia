package com.synergia.platform.common.storage;

import com.synergia.platform.common.config.AppProperties;
import com.synergia.platform.common.exception.ApiException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.urlconnection.UrlConnectionHttpClient;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.S3Configuration;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;

public class S3CompatibleStorageAdapter implements FileStorageAdapter {

    private final S3Client s3Client;
    private final S3Presigner presigner;
    private final String bucket;
    private final Duration presignedTtl;

    public S3CompatibleStorageAdapter(AppProperties.StorageProperties.R2Properties r2) {
        var creds = StaticCredentialsProvider.create(AwsBasicCredentials.create(r2.accessKeyId(), r2.secretAccessKey()));
        Region region = Region.of(r2.region() != null && !r2.region().isBlank() ? r2.region() : "auto");
        URI endpoint = URI.create(r2.endpoint());
        S3Configuration serviceConfig = S3Configuration.builder().pathStyleAccessEnabled(true).build();

        this.s3Client = S3Client.builder()
            .httpClient(UrlConnectionHttpClient.builder().build())
            .credentialsProvider(creds)
            .endpointOverride(endpoint)
            .region(region)
            .serviceConfiguration(serviceConfig)
            .build();

        this.presigner = S3Presigner.builder()
            .credentialsProvider(creds)
            .endpointOverride(endpoint)
            .region(region)
            .serviceConfiguration(serviceConfig)
            .build();

        this.bucket = r2.bucket();
        this.presignedTtl = Duration.ofSeconds(Math.max(60, r2.presignedTtlSeconds()));
    }

    @Override
    public String providerName() {
        return "r2";
    }

    @Override
    public boolean isEnabled() {
        return true;
    }

    @Override
    public StoredObjectMetadata store(String objectKey, String contentType, long sizeBytes, InputStream content) {
        try {
            byte[] bytes = content.readAllBytes();
            String sha256 = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
            PutObjectRequest req = PutObjectRequest.builder()
                .bucket(bucket)
                .key(objectKey)
                .contentType(contentType)
                .contentLength((long) bytes.length)
                .build();
            s3Client.putObject(req, RequestBody.fromInputStream(new ByteArrayInputStream(bytes), bytes.length));
            return new StoredObjectMetadata(objectKey, providerName(), bytes.length, sha256);
        } catch (IOException | NoSuchAlgorithmException ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "R2_UPLOAD_FAILED", "Object storage upload failed.");
        }
    }

    @Override
    public InputStream openStream(String objectKey) {
        return s3Client.getObject(GetObjectRequest.builder().bucket(bucket).key(objectKey).build());
    }

    @Override
    public Optional<String> createSignedDownloadUrl(String objectKey, String downloadFilename) {
        String safeName = downloadFilename == null
            ? "attachment"
            : downloadFilename.replaceAll("[\\r\\n\"\\\\]", "_");
        GetObjectRequest getReq = GetObjectRequest.builder()
            .bucket(bucket)
            .key(objectKey)
            .responseContentDisposition("attachment; filename=\"" + safeName + "\"")
            .build();
        GetObjectPresignRequest presignReq = GetObjectPresignRequest.builder()
            .signatureDuration(presignedTtl)
            .getObjectRequest(getReq)
            .build();
        return Optional.of(presigner.presignGetObject(presignReq).url().toString());
    }

    @Override
    public void delete(String objectKey) {
        s3Client.deleteObject(DeleteObjectRequest.builder().bucket(bucket).key(objectKey).build());
    }
}
