package com.synergia.platform.auth.api;

import com.synergia.platform.common.config.DevSeedInitializer;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("dev")
@ConditionalOnProperty(name = "synergia.seed.enabled", havingValue = "true")
@RequestMapping("/api/v1/system")
public class DevDemoController {

    public record DemoAccountOption(String label, String email, String role, String description) {}

    @GetMapping("/demo-accounts")
    public MapResponse demoAccounts() {
        return new MapResponse(
            DevSeedInitializer.DEV_PASSWORD,
            List.of(
                new DemoAccountOption("Builder Lead (Maya)", "maya@synergia.local", "TEAM_LEAD", "Active workspace lead & builder"),
                new DemoAccountOption("Builder UI/A11y (Arjun)", "arjun@synergia.local", "CONTRIBUTOR", "Frontend & WCAG contributor"),
                new DemoAccountOption("Org Publisher (Metro Housing)", "civic@synergia.local", "ORG_OWNER", "Publishes challenges & reviews apps"),
                new DemoAccountOption("Moderator (Daniel)", "mod@synergia.local", "MODERATOR", "Moderation & challenge review queue"),
                new DemoAccountOption("Platform Admin (Claire)", "admin@synergia.local", "PLATFORM_ADMIN", "Full platform oversight & audit logs")
            )
        );
    }

    public record MapResponse(String password, List<DemoAccountOption> accounts) {}
}
