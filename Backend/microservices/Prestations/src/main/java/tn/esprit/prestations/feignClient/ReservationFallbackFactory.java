package tn.esprit.prestations.feignClient;

import tn.esprit.prestations.exception.ServiceIndisponibleException;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;

import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import feign.codec.DecodeException;

@Component
public class ReservationFallbackFactory
        implements FallbackFactory<ReservationClient> {

    @Override
    public ReservationClient create(Throwable cause) {

        return id -> {

            Throwable erreur = cause;

            while (erreur != null) {

                if (erreur instanceof ResponseStatusException ex) {

                    if (ex.getStatusCode().value() == 404) {
                        throw new ResourceNotFoundException(
                                "Reservation de sejour", id);
                    }

                    throw ex;
                }

                if (erreur instanceof ConflictException ex) {
                    throw ex;
                }

                if (erreur instanceof ResourceNotFoundException ex) {
                    throw ex;
                }

                if (erreur instanceof DecodeException) {

                    throw new ResponseStatusException(
                            HttpStatus.BAD_GATEWAY,
                            "Reponse MS2 illisible", erreur);
                }

                erreur = erreur.getCause();
            }

            throw new ServiceIndisponibleException(
                    "Microservice reservation indisponible",
                    cause);
        };
    }
}