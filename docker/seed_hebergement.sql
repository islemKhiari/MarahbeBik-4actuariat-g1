-- Seed demo hebergement_db
INSERT INTO equipement (type, supplement) VALUES
('PETIT_DEJEUNER', 10.00), ('PARKING', 5.00), ('PISCINE', 15.00),
('SALLE_DE_SPORT', 8.00), ('DEMI_PENSION', 25.00), ('TOUT_COMPRIS', 45.00);

UPDATE maison_hote SET nom='Riad des Oliviers', ville='Tunis', adresse='Rue de la Medina, Tunis', description='Riad traditionnel au coeur de la Medina, patio Andalou et roof-top avec vue sur la ville.' WHERE id=1;
UPDATE maison_hote SET nom='Dar El Bahr', ville='Hammamet', adresse='Corniche, Hammamet', description='Maison bleue et blanche face a la marina, 200m de la plage.' WHERE id=2;
INSERT INTO maison_hote (nom, ville, adresse, description, proprietaire_id) VALUES
('Maison Medina', 'Tunis', 'Rue Sidi Bou Khrissan, Tunis', 'Maison d hotes dans la Medina, ideale pour decouvrir la ville a pied.', 'prop-001'),
('Chalet Sidi Mahrez', 'Djerba', 'Zone touristique, Houmt Souk', 'Chalet familial proche de la plage, parfait pour les vacances en famille.', 'prop-001');

INSERT INTO chambre (id, nom, type, capacite, prix_par_nuit, maison_id) VALUES
(3, 'Chambre Patio', 'DOUBLE', 2, 120.00, 1),
(4, 'Suite Andalouse', 'SUITE', 3, 220.00, 1),
(5, 'Chambre Vue Mer', 'DOUBLE', 2, 160.00, 2),
(6, 'Suite Familiale', 'FAMILIALE', 5, 280.00, 2),
(7, 'Chambre Standard', 'SIMPLE', 1, 80.00, 3),
(8, 'Chambre Double Medina', 'DOUBLE', 2, 110.00, 3),
(9, 'Chambre Simple', 'SIMPLE', 2, 90.00, 4),
(10, 'Chambre Familiale', 'FAMILIALE', 4, 190.00, 4);

INSERT INTO chambre_equipement (chambre_id, equipement_id) VALUES
(1,1),(1,2),(1,3),(2,1),(2,4),(2,6),(3,1),(3,2),(3,5),
(4,2),(4,3),(5,1),(5,2),(5,3),(6,1),(7,2),(7,5),(8,2),(8,3),(9,2),(9,3);
