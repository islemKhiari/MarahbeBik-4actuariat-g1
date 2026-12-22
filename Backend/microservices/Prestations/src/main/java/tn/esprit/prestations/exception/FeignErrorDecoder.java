package tn.esprit.prestations.exception;

import feign.Response;
import feign.codec.ErrorDecoder;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class FeignErrorDecoder implements ErrorDecoder {

    @Override
    public Exception decode(String methodKey, Response response) {

        return switch (response.status()) {

            case 400 -> new RemoteClientException(
                    HttpStatus.BAD_REQUEST,
                    "Requete distante invalide");

            case 401, 403 -> new RemoteClientException(
                    HttpStatus.FORBIDDEN, "Vous ne pouvez pas consulter cette réservation.");

            case 404 -> new RemoteClientException(
                    HttpStatus.NOT_FOUND,
                    "Ressource distante introuvable");

            case 409 -> new ConflictException(
                    "Conflit dans le microservice distant");

            case 503, 504 -> new ServiceIndisponibleException(
                    "Microservice distant indisponible");

            default -> new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Erreur du microservice distant : "
                            + response.status());
        };
    }
}
