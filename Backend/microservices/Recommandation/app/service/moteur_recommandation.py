from sqlalchemy.orm import Session
from app.client.avis_client import AvisClient
from app.client.hebergement_client import HebergementClient
from app.dto.recommandation_dto import RecommandationRequest, RecommandationResponse
from app.mapper.recommandation_mapper import RecommandationMapper
from app.repository.preference_repository import PreferenceRepository
from app.repository.recommandation_repository import RecommandationRepository

# Poids du score final : moitie matching des preferences, moitie avis voyageurs
POIDS_MATCH = 0.5
POIDS_AVIS = 0.5
LIMITE_MAISONS = 10
TOP_PAR_PREFERENCE = 5
NOTE_NEUTRE = 0.5  # aucune note disponible -> milieu de l'echelle 0..1


class MoteurRecommandation:
    """Calcule et persiste les recommandations d'un voyageur.

    score = 0.5 * matching_preferences + 0.5 * (moyenne_avis / 5)

    matching_preferences (0..1) :
      +0.4 ville identique a la destination preferee
      +0.3 une chambre a un prix dans [budgetMin, budgetMax]
      +0.3 une chambre correspond au typeHebergement preferee
    """

    def __init__(self, db: Session):
        self.db = db
        self.preferences = PreferenceRepository(db)
        self.recommandations = RecommandationRepository(db)

    async def generer_pour_voyageur(self, voyageur_id: str, token: str | None) -> list[RecommandationResponse]:
        preferences = self.preferences.find_by_voyageur_id(voyageur_id)
        if not preferences:
            return []

        hebergement = HebergementClient(token)
        avis = AvisClient(token)
        crees = []
        try:
            for preference in preferences:
                candidats = await self._candidats(preference, hebergement, avis)
                # regeneration : on remplace les anciennes recommandations de cette preference
                for ancienne in self.recommandations.find_by_preference_id(preference.idPreference):
                    self.recommandations.delete(ancienne)
                for hebergement_id, score in candidats[:TOP_PAR_PREFERENCE]:
                    dto = RecommandationRequest(
                        idPreference=preference.idPreference,
                        voyageurId=voyageur_id,
                        hebergementId=hebergement_id,
                        scoreGlobal=score,
                    )
                    entity = RecommandationMapper.to_entity(dto)
                    entity.preference = preference
                    crees.append(RecommandationMapper.to_response(self.recommandations.save(entity)))
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        finally:
            await hebergement.close()
            await avis.close()

        return sorted(crees, key=lambda r: r.scoreGlobal, reverse=True)

    async def _candidats(self, preference, hebergement: HebergementClient, avis: AvisClient):
        maisons = await hebergement.get_maisons(
            ville=preference.destination,
            budget_max=float(preference.budgetMax),
        )
        scores = {}
        for maison in maisons[:LIMITE_MAISONS]:
            maison_id = maison.get("id")
            if maison_id is None:
                continue
            match = self._score_match(preference, maison)
            note = await avis.get_moyenne_note_maison(maison_id)
            score = POIDS_MATCH * match + POIDS_AVIS * ((note / 5.0) if note else NOTE_NEUTRE)
            scores[maison_id] = round(score, 4)
        return sorted(scores.items(), key=lambda item: item[1], reverse=True)

    @staticmethod
    def _score_match(preference, maison) -> float:
        score = 0.0
        if (maison.get("ville") or "").strip().lower() == preference.destination.strip().lower():
            score += 0.4
        chambres = maison.get("chambres") or []
        budget_min = float(preference.budgetMin)
        budget_max = float(preference.budgetMax)
        if any(
            budget_min <= float(chambre.get("prixParNuit") or 0) <= budget_max
            for chambre in chambres
        ):
            score += 0.3
        if any(
            (chambre.get("type") or "").upper() == preference.typeHebergement.strip().upper()
            for chambre in chambres
        ):
            score += 0.3
        return score
