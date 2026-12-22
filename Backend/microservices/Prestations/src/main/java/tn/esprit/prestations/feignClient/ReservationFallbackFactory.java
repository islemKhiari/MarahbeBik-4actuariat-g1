package tn.esprit.prestations.feignClient;

import feign.codec.DecodeException;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.prestations.dto.ReservationResponse;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;
import tn.esprit.prestations.exception.ServiceIndisponibleException;

import java.util.List;

@Component
public class ReservationFallbackFactory implements FallbackFactory<ReservationClient> {
    @Override
    public ReservationClient create(Throwable cause) {
        return new ReservationClient() {
            @Override
            public List<ReservationResponse> lister() {
                throw traiter(cause, null);
            }

            @Override
            public ReservationResponse findById(Long id) {
                throw traiter(cause, id);
            }
        };
    }

    private RuntimeException traiter(Throwable cause, Long id) {
        for (Throwable erreur = cause; erreur != null; erreur = erreur.getCause()) {
            if (erreur instanceof ResponseStatusException ex) {
                if (id != null && ex.getStatusCode().value() == 404)
                    return new ResourceNotFoundException("Réservation de séjour", id);
                return ex;
            }
            if (erreur instanceof ConflictException ex) return ex;
            if (erreur instanceof ResourceNotFoundException ex) return ex;
            if (erreur instanceof DecodeException)
                return new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Réponse du service de séjours illisible", erreur);
        }
        return new ServiceIndisponibleException("Service de séjours indisponible", cause);
    }
}
