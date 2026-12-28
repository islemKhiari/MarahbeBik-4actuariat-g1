package tn.esprit.prestations;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;
import tn.esprit.prestations.config.FeignAuthConfig;

@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients(defaultConfiguration = FeignAuthConfig.class)
public class PrestationsApplication {

    public static void main(String[] args) {
        SpringApplication.run(PrestationsApplication.class, args);
    }
}