from sqlalchemy.orm import Session
from app.client.groq_client import GroqClient
from app.client.hebergement_client import HebergementClient
from app.entity import Recommandation
from app.exception.resource_not_found import ResourceNotFoundException
from app.repository.recommandation_repository import RecommandationRepository

FALLBACK = "Cette maison correspond bien a vos preferences de voyage et beneficie de bonnes evaluations."


class ExplicationService:
    """Genere une justification en langage naturel pour une recommandation via Groq."""

    def __init__(self, db: Session):
        self.db = db
        self.repository = RecommandationRepository(db)

    async def expliquer(self, identifiant: int, token: str | None) -> str:
        reco = self._get(identifiant)
        preference = reco.preference

        hebergement = HebergementClient(token)
        try:
            maison = await hebergement.get_maison(reco.hebergementId)
        finally:
            await hebergement.close()

        groq = GroqClient()
        try:
            texte = await groq.expliquer(self._prompt(reco, preference, maison))
        finally:
            await groq.close()
        return texte or FALLBACK

    def _get(self, identifiant: int) -> Recommandation:
        entity = self.repository.find_by_id(identifiant)
        if entity is None:
            raise ResourceNotFoundException("Recommandation", identifiant)
        return entity

    @staticmethod
    def _prompt(reco: Recommandation, preference, maison: dict | None) -> str:
        lignes = [
            "Explique au voyageur pourquoi cet hebergement lui est recommande.",
            "",
            "Preferences du voyageur :",
            f"- Destination souhaitee : {preference.destination}",
            f"- Budget : {preference.budgetMin} a {preference.budgetMax} par nuit",
            f"- Type d'hebergement : {preference.typeHebergement}",
            "",
            f"Score de correspondance calcule : {reco.scoreGlobal:.2f} sur 1",
        ]
        if maison:
            lignes += [
                "",
                "Hebergement recommande :",
                f"- Nom : {maison.get('nom', 'inconnu')}",
                f"- Ville : {maison.get('ville', 'inconnue')}",
                f"- Description : {maison.get('description') or 'non renseignee'}",
            ]
            chambres = maison.get("chambres") or []
            if chambres:
                lignes.append("- Chambres : " + ", ".join(
                    f"{c.get('nom', '?')} ({c.get('type', '?')}, {c.get('prixParNuit', '?')} par nuit)"
                    for c in chambres[:5]
                ))
        return "\n".join(lignes)
