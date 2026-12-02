package com.synergia.platform.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class OpenApiConfig {

    @Bean
    OpenAPI synergiaOpenApi() {
        return new OpenAPI()
            .info(new Info()
                .title("SYNERGIA Platform API")
                .version("1.0.0")
                .description("Problem-to-solution challenge discovery, team collaboration, evaluation, and impact verification API.")
                .contact(new Contact().name("SYNERGIA Platform")))
            .components(new Components()
                .addSecuritySchemes("bearerAuth", new SecurityScheme()
                    .type(SecurityScheme.Type.HTTP)
                    .scheme("bearer")
                    .bearerFormat("JWT")));
    }
}
