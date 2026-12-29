package tn.esprit.ms2_reservation.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.http.HttpMethod;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;

@Configuration
public class SecurityConfig {
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtAuthenticationConverter converter =
                new JwtAuthenticationConverter();
        converter.setPrincipalClaimName("preferred_username");
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {

            Collection<GrantedAuthority> authorities =
                    new ArrayList<>();

            // Conserver les authorities des scopes OAuth2
            JwtGrantedAuthoritiesConverter scopesConverter =
                    new JwtGrantedAuthoritiesConverter();

            Collection<GrantedAuthority> scopes =
                    scopesConverter.convert(jwt);

            if (scopes != null) {
                authorities.addAll(scopes);
            }

            // Lire les rôles du realm Keycloak
            Map<String, Object> realmAccess =
                    jwt.getClaim("realm_access");

            if (realmAccess != null
                    && realmAccess.get("roles") instanceof Collection<?> roles) {

                roles.stream()
                        .filter(String.class::isInstance)
                        .map(String.class::cast)
                        .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                        .forEach(authorities::add);
            }

            return authorities;
        });

        return converter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http
                .csrf(csrf -> csrf.disable())

                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
                )

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html",
                                "/actuator/health",
                                "/actuator/health/**",
                                "/actuator/prometheus",
                                "/ms1/v3/api-docs/**",
                                "/ms2/v3/api-docs/**",
                                "/ms3/v3/api-docs/**",
                                "/ms4/v3/api-docs/**",
                                "/ms5/openapi.json"
                        ).permitAll()

                        .requestMatchers(HttpMethod.POST, "/api/reservations")
                        .hasAnyRole("VOYAGEUR", "ADMIN")

                        .requestMatchers(HttpMethod.POST, "/api/reservations/*/annuler")
                        .hasAnyRole("VOYAGEUR", "ADMIN")

                        .requestMatchers(HttpMethod.POST, "/api/reservations/*/terminer")
                        .hasAnyRole("HOTE", "ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/reservations/port")
                        .hasAnyRole("VOYAGEUR", "HOTE", "ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/reservations/**")
                        .hasAnyRole("VOYAGEUR", "HOTE", "ADMIN")

                        .anyRequest().authenticated()
                        )

                .oauth2ResourceServer(oauth2 ->
                        oauth2.jwt(jwt ->
                                jwt.jwtAuthenticationConverter(jwtAuthenticationConverter())
                        )
                );

        return http.build();
    }
}