
from fastapi import APIRouter, Depends, Response, Request
from sqlalchemy.orm import Session
from app.config.database import get_db
from app.config.security import require_roles
from app.dto.recommandation_dto import RecommandationRequest, RecommandationResponse
from app.service.recommandation_service import RecommandationService

router = APIRouter(
    prefix="/api/recommandations",
    tags=["Recommandation"]
)


@router.get(
    "/port",
    summary="Identifier le port de l'instance",
    description="Afficher le port de l'instance Recommandation ayant traite la requete afin de tester le Load Balancing.",
    response_description="Port de l'instance retourne avec succes",
    dependencies=[Depends(require_roles("VOYAGEUR", "HOTE", "ADMIN"))]
)
def get_port(request: Request):
    return f"Reponse depuis Recommandation - Port : {request.scope['server'][1]}"


@router.post(
    "",
    response_model=RecommandationResponse,
    status_code=201,
    summary="Creer une recommandation",
    description="Ajouter une nouvelle recommandation.",
    response_description="Recommandation creee avec succes",
    dependencies=[Depends(require_roles("VOYAGEUR", "ADMIN"))]
)
def create(dto: RecommandationRequest, db: Session = Depends(get_db)):
    return RecommandationService(db).create(dto)


@router.get(
    "",
    response_model=list[RecommandationResponse],
    summary="Lister les recommandations",
    description="Recuperer la liste de toutes les recommandations.",
    response_description="Liste des recommandations recuperee avec succes",
    dependencies=[Depends(require_roles("VOYAGEUR", "HOTE", "ADMIN"))]
)
def find_all(db: Session = Depends(get_db)):
    return RecommandationService(db).find_all()


@router.get(
    "/{identifiant}",
    response_model=RecommandationResponse,
    summary="Rechercher une recommandation par ID",
    description="Recuperer les informations d'une recommandation a partir de son identifiant.",
    response_description="Recommandation recuperee avec succes",
    dependencies=[Depends(require_roles("VOYAGEUR", "HOTE", "ADMIN"))]
)
def find_by_id(identifiant: int, db: Session = Depends(get_db)):
    return RecommandationService(db).find_by_id(identifiant)


@router.put(
    "/{identifiant}",
    response_model=RecommandationResponse,
    summary="Modifier une recommandation",
    description="Mettre a jour les informations d'une recommandation existante.",
    response_description="Recommandation modifiee avec succes",
    dependencies=[Depends(require_roles("VOYAGEUR", "ADMIN"))]
)
def update(identifiant: int, dto: RecommandationRequest, db: Session = Depends(get_db)):
    return RecommandationService(db).update(identifiant, dto)


@router.delete(
    "/{identifiant}",
    status_code=204,
    response_class=Response,
    summary="Supprimer une recommandation",
    description="Supprimer une recommandation a partir de son identifiant.",
    response_description="Recommandation supprimee avec succes",
    dependencies=[Depends(require_roles("VOYAGEUR", "ADMIN"))]
)
def delete(identifiant: int, db: Session = Depends(get_db)):
    RecommandationService(db).delete(identifiant)
    return Response(status_code=204)
