package tn.esprit.prestations.feignClient;

import feign.codec.DecodeException;

import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import tn.esprit.prestations.dto.MaisonResponse;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;
import tn.esprit.prestations.exception.ServiceIndisponibleException;

@Component
public class HebergementFallbackFactory
        implements FallbackFactory<HebergementClient> {

    @Override
    public HebergementClient create(Throwable cause) {

        return new HebergementClient() {

            @Override
            public MaisonResponse findById(Long id) {
                throw traiterErreur(cause, id);
            }

            @Override
            public String getPort() {
                throw traiterErreur(cause, null);
            }
        };
    }

    private RuntimeException traiterErreur(
            Throwable cause, Long id) {

        Throwable erreur = cause;

        while (erreur != null) {

            if (erreur instanceof ResponseStatusException ex) {

                if (ex.getStatusCode().value() == 404
                        && id != null) {

                    return new ResourceNotFoundException(
                            "Maison", id);
                }

                return ex;
            }

            if (erreur instanceof ConflictException ex) {
                return ex;
            }

            if (erreur instanceof ResourceNotFoundException ex) {
                return ex;
            }

            if (erreur instanceof DecodeException) {

                return new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Reponse MS1 illisible",
                        erreur);
            }

            erreur = erreur.getCause();
        }

        return new ServiceIndisponibleException(
                "Microservice hebergement indisponible",
                cause);
    }
}