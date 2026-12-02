package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

class SynergiaPlatformApplicationTests extends AbstractIntegrationTest {

    @Test
    void contextLoadsAndCapabilitiesExposeZeroCostDefaults() {
        ResponseEntity<Map> res = client().get()
            .uri("/system/capabilities")
            .retrieve()
            .toEntity(Map.class);
        assertEquals(200, res.getStatusCode().value());
        assertEquals("local", res.getBody().get("storageProvider"));
        assertEquals(Boolean.TRUE, res.getBody().get("uploadsEnabled"));
        assertEquals(Boolean.FALSE, res.getBody().get("paymentsEnabled"));
    }
}
