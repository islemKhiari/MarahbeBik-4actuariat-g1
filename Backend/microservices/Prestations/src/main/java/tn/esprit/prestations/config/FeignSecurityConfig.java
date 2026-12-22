package tn.esprit.prestations.config;

import feign.RequestInterceptor;

import org.springframework.cloud.circuitbreaker.resilience4j.Resilience4JCircuitBreakerFactory;
import org.springframework.cloud.client.circuitbreaker.Customizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.concurrent.DelegatingSecurityContextExecutorService;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.concurrent.Executors;

@Configuration
public class FeignSecurityConfig {

    @Bean
    public Customizer<Resilience4JCircuitBreakerFactory> securityContextCircuitBreakerCustomizer() {
        return factory -> factory.configureExecutorService(
                new DelegatingSecurityContextExecutorService(Executors.newCachedThreadPool())
        );
    }

    @Bean
    public RequestInterceptor jwtRequestInterceptor() {

        return requestTemplate -> {

            Authentication authentication =
                    SecurityContextHolder.getContext()
                            .getAuthentication();

            if (authentication instanceof JwtAuthenticationToken jwtAuth) {

                String token = jwtAuth.getToken().getTokenValue();

                requestTemplate.header(
                        "Authorization",
                        "Bearer " + token
                );
            }
        };
    }
}