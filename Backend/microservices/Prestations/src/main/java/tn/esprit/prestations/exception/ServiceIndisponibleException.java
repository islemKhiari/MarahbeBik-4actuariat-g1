package tn.esprit.prestations.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public class ServiceIndisponibleException
        extends ResponseStatusException {

    public ServiceIndisponibleException(String message) {

        super(HttpStatus.SERVICE_UNAVAILABLE, message);
    }

    public ServiceIndisponibleException(
            String message, Throwable cause) {

        super(HttpStatus.SERVICE_UNAVAILABLE, message, cause);
    }
}