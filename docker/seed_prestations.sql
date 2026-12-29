-- Seed demo prestations_db
INSERT INTO prestations (titre, description, categorie, prix, capacite_max, hebergement_id, date, active) VALUES
('Visite de la Medina', 'Decouverte guidee de la Medina de Tunis : souks, artisanat et histoire.', 'CULTURE', 35.00, 12, 1, '2027-01-15 09:00:00', b'1'),
('Excursion vers le Desert', 'Journee complete dans le desert de Tataouine avec diner sous les etoiles.', 'EXCURSION', 120.00, 20, 1, '2027-01-20 07:00:00', b'1'),
('Cours de cuisine tunisienne', 'Apprenez a preparer brik, couscous et baklawa avec un chef local.', 'BIEN_ETRE', 45.00, 8, 1, '2027-01-18 16:00:00', b'1'),
('Location de velo', 'Venez explorer la ville a velo, casque et carte inclus.', 'LOISIRS', 15.00, 5, 3, '2027-01-12 08:00:00', b'1'),
('SPA et Hammam', 'Soins traditionnels et massage relaxant de 1h.', 'BIEN_ETRE', 60.00, 6, 2, '2027-01-14 10:00:00', b'1'),
('Observation des flamants roses', 'Sortie en barque dans la lagune de Djerba au coucher du soleil.', 'EXCURSION', 40.00, 15, 4, NULL, b'1'),
('Restaurant traditionnel', 'Diner de 3 plats dans un restaurant de la vieille ville.', 'RESTAURATION', 55.00, 30, 3, '2027-01-16 20:00:00', b'1');
