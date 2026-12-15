package com.synergia.platform;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

class SynergiaPlatformApplicationTests extends AbstractIntegrationTest {

    @Test
    void contextLoadsAndCapabilitiesExposeZeroCostDefaults() {
        ResponseEntity<Map<String, Object>> res = get("/system/capabilities")
            .toEntity(MAP_TYPE);
        assertEquals(200, res.getStatusCode().value());
        Map<String, Object> body = requireBody(res);
        assertEquals("local", body.get("storageProvider"));
        assertEquals(Boolean.TRUE, body.get("uploadsEnabled"));
        assertEquals(Boolean.FALSE, body.get("paymentsEnabled"));
    }
}
