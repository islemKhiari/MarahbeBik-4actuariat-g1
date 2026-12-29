package tn.esprit.ms1_hebergement.exception;

/** Une API externe (ex : Open-Meteo) ne répond pas correctement. */
public class ServiceExterneException extends RuntimeException {

    public ServiceExterneException(String message, Throwable cause) {
        super(message, cause);
    }
}
