-- Seed demo reservation_db
-- Sejours TERMINEES (permettent les avis) + CONFIRMEE futures + historique + blocs

INSERT INTO reservation (date_arrivee, date_depart, identifiant_chambre, identifiant_hebergement,
    identifiant_hote, identifiant_voyageur, prix_total, statut, politique_annulation_id)
VALUES
-- TERMINEE : Djerba, 3 nuits x 90
('2026-11-10','2026-11-13', 9, 4, 'prop-001','voy-004', 270.00, 'TERMINEE', 1),
-- TERMINEE : Medina Tunis, 3 nuits x 110
('2026-12-05','2026-12-08', 8, 3, 'prop-001','voy-004', 330.00, 'TERMINEE', 1),
-- CONFIRMEE : Hammamet vue mer, 4 nuits x 160
('2027-02-14','2027-02-18', 5, 2, 'prop-001','voy-004', 640.00, 'CONFIRMEE', 1),
-- CONFIRMEE : Suite familiale Dar El Bahr, 4 nuits x 280
('2027-03-01','2027-03-05', 6, 2, 'prop-001','voy-004', 1120.00, 'CONFIRMEE', 1);

-- Historique de statut
INSERT INTO historique_statut (reservation_id, ancien_statut, nouveau_statut, modifie_le, modifie_par, motif) VALUES
(6, NULL, 'CONFIRMEE', '2026-10-01 10:00:00+00', 'voy-004', 'Reservation creee'),
(6, 'CONFIRMEE', 'TERMINEE', '2026-11-13 12:00:00+00', 'prop-001', 'Sejour termine'),
(7, NULL, 'CONFIRMEE', '2026-11-20 09:00:00+00', 'voy-004', 'Reservation creee'),
(7, 'CONFIRMEE', 'TERMINEE', '2026-12-08 12:00:00+00', 'prop-001', 'Sejour termine'),
(8, NULL, 'CONFIRMEE', '2027-01-05 14:00:00+00', 'voy-004', 'Reservation creee'),
(9, NULL, 'CONFIRMEE', '2027-01-10 11:00:00+00', 'voy-004', 'Reservation creee');

-- Blocs de disponibilite pour les nouvelles reservations (motif RESERVATION)
INSERT INTO bloc_disponibilite (identifiant_chambre, identifiant_reservation, date_debut, date_fin, motif) VALUES
(9, 6, '2026-11-10', '2026-11-13', 'RESERVATION'),
(8, 7, '2026-12-05', '2026-12-08', 'RESERVATION'),
(5, 8, '2027-02-14', '2027-02-18', 'RESERVATION'),
(6, 9, '2027-03-01', '2027-03-05', 'RESERVATION');

-- Blocage manuel : maintenance sur la chambre Patio (id 3) en janvier
INSERT INTO bloc_disponibilite (identifiant_chambre, identifiant_reservation, date_debut, date_fin, motif) VALUES
(3, NULL, '2027-01-20', '2027-01-22', 'Maintenance salle de bain');
