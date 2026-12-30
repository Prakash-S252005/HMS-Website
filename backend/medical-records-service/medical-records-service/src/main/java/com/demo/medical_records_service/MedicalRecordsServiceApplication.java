package com.demo.medical_records_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients(basePackages = "com.demo.medical_records_service.client")
public class MedicalRecordsServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(MedicalRecordsServiceApplication.class, args);
	}

}
