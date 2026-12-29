from sqlalchemy import select
from sqlalchemy.orm import Session
from app.entity import Recommandation

class RecommandationRepository:
    def __init__(self, db: Session): self.db = db
    def find_all(self):
        return self.db.scalars(select(Recommandation).order_by(Recommandation.idRecommendation)).all()
    def find_by_id(self, identifiant):
        return self.db.get(Recommandation, identifiant)
    def find_by_hebergement_id(self, hebergement_id):
        return self.db.scalars(select(Recommandation).where(Recommandation.hebergementId == hebergement_id)).all()
    def exists_by_preference_id(self, identifiant):
        return self.db.scalar(select(Recommandation.idRecommendation).where(Recommandation.idPreference == identifiant).limit(1)) is not None
    def find_by_preference_id(self, identifiant):
        return self.db.scalars(select(Recommandation).where(Recommandation.idPreference == identifiant)).all()
    def find_by_voyageur_id(self, voyageur_id):
        return self.db.scalars(select(Recommandation).where(Recommandation.voyageurId == voyageur_id).order_by(Recommandation.scoreGlobal.desc())).all()
    def save(self, entity):
        self.db.add(entity)
        self.db.flush()
        return entity
    def delete(self, entity):
        self.db.delete(entity)
        self.db.flush()
