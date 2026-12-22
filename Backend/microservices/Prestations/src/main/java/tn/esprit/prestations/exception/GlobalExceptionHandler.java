package tn.esprit.prestations.exception;

import feign.FeignException;
import feign.RetryableException;
import feign.codec.DecodeException;

import lombok.extern.slf4j.Slf4j;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // Ressource introuvable - 404
    @ExceptionHandler(ResourceNotFoundException.class)
    public ProblemDetail handleNotFound(
            ResourceNotFoundException ex) {

        return problem(
                HttpStatus.NOT_FOUND,
                "Resource not found",
                ex.getMessage());
    }

    // Conflit metier - 409
    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(
            ConflictException ex) {

        ProblemDetail pd = problem(HttpStatus.CONFLICT, "Conflit", ex.getMessage());
        pd.setProperty("motif", ex.getMessage());
        return pd;
    }

    // Erreurs de validation - 400
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(
            MethodArgumentNotValidException ex) {

        Map<String, String> errors = new LinkedHashMap<>();

        for (FieldError error :
                ex.getBindingResult().getFieldErrors()) {

            errors.putIfAbsent(
                    error.getField(),
                    error.getDefaultMessage());
        }

        ProblemDetail pd = problem(
                HttpStatus.BAD_REQUEST,
                "Validation failed",
                "One or more fields are invalid");

        pd.setProperty("errors", errors);

        return pd;
    }

    // Corps JSON invalide - 400
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleUnreadable(
            HttpMessageNotReadableException ex) {

        return problem(
                HttpStatus.BAD_REQUEST,
                "Malformed request",
                "Request body is missing or is not valid JSON");
    }

    // Type de parametre invalide - 400
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleTypeMismatch(
            MethodArgumentTypeMismatchException ex) {

        return problem(
                HttpStatus.BAD_REQUEST,
                "Invalid parameter",
                "Parameter '" + ex.getName()
                        + "' has an invalid value: "
                        + ex.getValue());
    }

    // Valeur invalide - 400
    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleIllegalArgument(
            IllegalArgumentException ex) {

        return problem(
                HttpStatus.BAD_REQUEST,
                "Invalid value",
                ex.getMessage());
    }

    // Microservice indisponible - 503
    @ExceptionHandler(ServiceIndisponibleException.class)
    public ProblemDetail handleServiceIndisponible(
            ServiceIndisponibleException ex) {

        log.warn("Microservice indisponible : {}", ex.getMessage());

        return problem(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Service unavailable",
                ex.getReason());
    }

    // Erreur de connexion ou timeout OpenFeign - 503
    @ExceptionHandler(RetryableException.class)
    public ProblemDetail handleRetryable(
            RetryableException ex) {

        log.warn("Erreur de connexion OpenFeign", ex);

        return problem(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Service unavailable",
                "Microservice distant indisponible");
    }

    // Reponse distante illisible - 502
    @ExceptionHandler(DecodeException.class)
    public ProblemDetail handleDecode(
            DecodeException ex) {

        log.error("Erreur de decodage OpenFeign", ex);

        return problem(
                HttpStatus.BAD_GATEWAY,
                "Bad gateway",
                "Reponse du microservice distant illisible");
    }

    // Autres erreurs OpenFeign
    @ExceptionHandler(FeignException.class)
    public ProblemDetail handleFeign(
            FeignException ex) {

        log.warn("Erreur OpenFeign - statut : {}", ex.status());

        return switch (ex.status()) {

            case 400 -> problem(
                    HttpStatus.BAD_REQUEST,
                    "Bad request",
                    "Requete distante invalide");

            case 404 -> problem(
                    HttpStatus.NOT_FOUND,
                    "Resource not found",
                    "Ressource distante introuvable");

            case 409 -> problem(
                    HttpStatus.CONFLICT,
                    "Conflict",
                    "Conflit dans le microservice distant");

            case -1, 503, 504 -> problem(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Service unavailable",
                    "Microservice distant indisponible");

            default -> problem(
                    HttpStatus.BAD_GATEWAY,
                    "Bad gateway",
                    "Erreur de communication inter-microservices");
        };
    }

    // Gestion des erreurs HTTP des services
    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail handleResponseStatus(
            ResponseStatusException ex) {

        return ex.getBody();
    }

    // Construction d'une reponse d'erreur standardisee
    private ProblemDetail problem(
            HttpStatus status,
            String title,
            String detail) {

        ProblemDetail pd =
                ProblemDetail.forStatusAndDetail(status, detail);

        pd.setTitle(title);

        return pd;
    }
}
