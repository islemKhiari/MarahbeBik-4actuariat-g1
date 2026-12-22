package tn.esprit.prestations.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public class RemoteClientException extends ResponseStatusException {

    public RemoteClientException(HttpStatus status, String message) {
        super(status, message);
    }
}