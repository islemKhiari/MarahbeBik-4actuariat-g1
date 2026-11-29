package tn.esprit.ms2_reservation.exception;

import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GestionnaireExceptions {

    @Schema(name = "Erreur", description = "Corps de réponse en cas d'erreur")
    public record Erreur(
            @Schema(description = "Code HTTP", example = "404") int statut,
            @Schema(description = "Description de l'erreur", example = "Réservation introuvable : 42") String message,
            @Schema(description = "Date et heure de l'erreur") LocalDateTime date) {}

    @ExceptionHandler(RessourceIntrouvableException.class)
    public ResponseEntity<Erreur> introuvable(RessourceIntrouvableException e) {
        return reponse(HttpStatus.NOT_FOUND, e.getMessage());       // 404
    }

    @ExceptionHandler(RequeteInvalideException.class)
    public ResponseEntity<Erreur> invalide(RequeteInvalideException e) {
        return reponse(HttpStatus.BAD_REQUEST, e.getMessage());     // 400
    }

    // MS1 injoignable
    @ExceptionHandler(ServiceIndisponibleException.class)
    public ResponseEntity<Erreur> indisponible(ServiceIndisponibleException e) {
        return reponse(HttpStatus.SERVICE_UNAVAILABLE, e.getMessage()); // 503
    }

    // Erreurs des annotations @NotBlank, @Min... des DTO
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Erreur> validation(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " : " + f.getDefaultMessage())
                .collect(Collectors.joining(", "));
        return reponse(HttpStatus.BAD_REQUEST, message);            // 400
    }

    // JSON mal formé ou valeur d'énumération inconnue
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Erreur> jsonInvalide(HttpMessageNotReadableException e) {
        return reponse(HttpStatus.BAD_REQUEST, "Corps de la requête invalide");
    }

    // Paramètre d'URL invalide (ex : statut=abc)
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Erreur> typeInvalide(MethodArgumentTypeMismatchException e) {
        return reponse(HttpStatus.BAD_REQUEST, "Valeur invalide pour : " + e.getName());
    }

    // Paramètre d'URL obligatoire absent (ex : chambreId) : même format d'erreur que les autres cas
    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<Erreur> parametreManquant(MissingServletRequestParameterException e) {
        return reponse(HttpStatus.BAD_REQUEST, "Paramètre obligatoire manquant : " + e.getParameterName());
    }

    private ResponseEntity<Erreur> reponse(HttpStatus statut, String message) {
        return ResponseEntity.status(statut)
                .body(new Erreur(statut.value(), message, LocalDateTime.now()));
    }
}
