package tn.esprit.prestations.exception;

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

    // Conflit - 409
    @ExceptionHandler(ConflictException.class)
    public ProblemDetail handleConflict(
            ConflictException ex) {

        return problem(
                HttpStatus.CONFLICT,
                "Conflict",
                ex.getMessage());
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

    // Gestion des erreurs HTTP des services
    // Notamment 400 et 503
    @ExceptionHandler(ResponseStatusException.class)
    public ProblemDetail handleResponseStatus(
            ResponseStatusException ex) {

        return ex.getBody();
    }

    // Construction d'une reponse d'erreur standardisee
    private ProblemDetail problem(
            HttpStatus status, String title, String detail) {

        ProblemDetail pd =
                ProblemDetail.forStatusAndDetail(status, detail);

        pd.setTitle(title);

        return pd;
    }
}