package tn.esprit.prestations.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;
import tools.jackson.databind.json.JsonMapper;
import java.util.ArrayList;
import java.util.List;

/** Les deux listes appartiennent exclusivement à une réservation. */
public final class ListesReservation {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private ListesReservation() {}

    @Converter
    public static class Invites implements AttributeConverter<List<String>, String> {
        public String convertToDatabaseColumn(List<String> liste) {
            return JSON.writeValueAsString(liste);
        }

        public List<String> convertToEntityAttribute(String valeur) {
            return valeur == null ? new ArrayList<>() :
                    new ArrayList<>(List.of(JSON.readValue(valeur, String[].class)));
        }
    }

    @Converter
    public static class Historique implements AttributeConverter<List<ReservationPrestation.Changement>, String> {
        public String convertToDatabaseColumn(List<ReservationPrestation.Changement> liste) {
            return JSON.writeValueAsString(liste);
        }

        public List<ReservationPrestation.Changement> convertToEntityAttribute(String valeur) {
            return valeur == null ? new ArrayList<>() :
                    new ArrayList<>(List.of(JSON.readValue(valeur, ReservationPrestation.Changement[].class)));
        }
    }
}
