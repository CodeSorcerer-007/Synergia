package com.synergia.platform;

import org.springframework.boot.SpringApplication;

public class TestSynergiaPlatformApplication {

	public static void main(String[] args) {
		SpringApplication.from(SynergiaPlatformApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
