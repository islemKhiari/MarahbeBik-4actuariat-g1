package tn.esprit.prestations.config;

import org.springframework.core.convert.converter.Converter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.Collection;
import java.util.ArrayList;
import java.util.Map;

public class KeycloakRoleConverter
        implements Converter<Jwt, Collection<GrantedAuthority>> {

    @Override
    public Collection<GrantedAuthority> convert(Jwt jwt) {

        Collection<GrantedAuthority> authorities =
                new ArrayList<>();

        Map<String, Object> realmAccess =
                jwt.getClaimAsMap("realm_access");

        if (realmAccess != null
                && realmAccess.get("roles") instanceof Collection<?> roles) {

            for (Object role : roles) {
                authorities.add(
                        new SimpleGrantedAuthority("ROLE_" + role)
                );
            }
        }

        return authorities;
    }
}