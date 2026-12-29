package tn.esprit.avis.avis.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.avis.avis.dto.AvisStatistiquesDTO;
import tn.esprit.avis.avis.dto.AvisTendanceDTO;
import tn.esprit.avis.avis.entity.Avis;
import tn.esprit.avis.avis.entity.StatutAvis;
import tn.esprit.avis.avis.repository.AvisRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.LongStream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AvisStatistiquesService {
    private final AvisRepository avisRepository;

    public AvisStatistiquesDTO statistiques(Long produitId) {
        long nombreAvis = avisRepository.countByMaisonIdAndStatut(produitId, StatutAvis.PUBLIE);
        Double moyenne = avisRepository.calculerMoyenneNoteMaison(produitId);
        Map<Integer, Long> repartition = new LinkedHashMap<>();
        for (int note = 1; note <= 5; note++) {
            repartition.put(note, 0L);
        }
        for (Object[] ligne : avisRepository.compterAvisParNote(produitId, StatutAvis.PUBLIE)) {
            repartition.put(((Number) ligne[0]).intValue(), ((Number) ligne[1]).longValue());
        }
        return AvisStatistiquesDTO.builder()
                .produitId(produitId)
                .nombreAvis(nombreAvis)
                .moyenne(arrondir(moyenne == null ? 0.0 : moyenne))
                .repartitionNotes(repartition)
                .build();
    }

    public List<AvisTendanceDTO> tendances(String periode, Long produitId) {
        int jours = switch (periode.toLowerCase()) {
            case "7j" -> 7;
            case "30j" -> 30;
            case "90j" -> 90;
            default -> throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "periode doit être 7j, 30j ou 90j");
        };
        LocalDate premierJour = LocalDate.now().minusDays(jours - 1L);
        LocalDateTime depuis = premierJour.atStartOfDay();
        List<Avis> avis = produitId == null
                ? avisRepository.findByStatutAndDateCreationGreaterThanEqualOrderByDateCreationAsc(
                        StatutAvis.PUBLIE, depuis)
                : avisRepository.findByMaisonIdAndStatutAndDateCreationGreaterThanEqualOrderByDateCreationAsc(
                        produitId, StatutAvis.PUBLIE, depuis);

        Map<LocalDate, List<Avis>> avisParJour = new TreeMap<>();
        for (Avis unAvis : avis) {
            if (unAvis.getDateCreation() != null) {
                avisParJour.computeIfAbsent(unAvis.getDateCreation().toLocalDate(), ignored -> new ArrayList<>())
                        .add(unAvis);
            }
        }
        LocalDate dernierJour = LocalDate.now();
        return LongStream.rangeClosed(0, ChronoUnit.DAYS.between(premierJour, dernierJour))
                .mapToObj(premierJour::plusDays)
                .map(date -> {
                    List<Avis> avisDuJour = avisParJour.getOrDefault(date, List.of());
                    double moyenne = avisDuJour.stream().mapToInt(Avis::getNote).average().orElse(0.0);
                    return AvisTendanceDTO.builder()
                            .date(date)
                            .nombreAvis(avisDuJour.size())
                            .moyenne(arrondir(moyenne))
                            .build();
                })
                .toList();
    }

    private double arrondir(double valeur) {
        return Math.round(valeur * 10.0) / 10.0;
    }
}
