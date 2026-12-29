-- Seed demo avis_db
-- reservations_eligibles : sejours TERMINEE (reservation_id 6 -> Djerba, 7 -> Medina)
INSERT INTO reservations_eligibles (reservation_id, date_fin_sejour, maison_id, voyageur_id) VALUES
(6, '2026-11-13', 4, 'voy-004'),
(7, '2026-12-08', 3, 'voy-004');

-- Avis publies sur les sejours termines
INSERT INTO avis (commentaire, date_creation, date_modification, date_reponse, maison_id, note,
    proprietaire_id, reponse_contenu, reservation_id, statut, voyageur_id) VALUES
('Chalet impeccable et tres propre. La plage est a 5 minutes a pied et le proprietaire est aux petits soins. Nous reviendrons cet ete !',
 '2026-11-14 10:30:00', '2026-11-14 10:30:00', '2026-11-15 09:00:00', 4, 5,
 'prop-001', 'Merci Yasmine, ravis que vous ayez apprecie votre sejour a Djerba ! A tres vite.',
 6, 'PUBLIE', 'voy-004'),
('Maison charmante dans la Medina, parfait pour decouvrir Tunis a pied. Petit bémol : la salle de bain est un peu petite.',
 '2026-12-09 18:45:00', '2026-12-09 18:45:00', NULL, 3, 4,
 'prop-001', NULL,
 7, 'PUBLIE', 'voy-004');
