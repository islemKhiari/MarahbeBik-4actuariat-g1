
from fastapi import APIRouter, Depends, Response, Request
from sqlalchemy.orm import Session
from app.config.database import get_db
from app.dto.recommandation_dto import RecommandationRequest, RecommandationResponse
from app.service.recommandation_service import RecommandationService
from app.service.moteur_recommandation import MoteurRecommandation
from app.service.explication_service import ExplicationService
from app.dto.recommandation_dto import ExplicationResponse

router = APIRouter(
    prefix="/api/recommandations",
    tags=["Recommandation"]
)


@router.get(
    "/port",
    summary="Identifier le port de l'instance",
    description="Afficher le port de l'instance Recommandation ayant traite la requete afin de tester le Load Balancing.",
    response_description="Port de l'instance retourne avec succes"
)
def get_port(request: Request):
    return f"Reponse depuis Recommandation - Port : {request.scope['server'][1]}"


@router.post(
    "",
    response_model=RecommandationResponse,
    status_code=201,
    summary="Creer une recommandation",
    description="Ajouter une nouvelle recommandation.",
    response_description="Recommandation creee avec succes"
)
def create(dto: RecommandationRequest, db: Session = Depends(get_db)):
    return RecommandationService(db).create(dto)


@router.get(
    "",
    response_model=list[RecommandationResponse],
    summary="Lister les recommandations",
    description="Recuperer la liste de toutes les recommandations.",
    response_description="Liste des recommandations recuperee avec succes"
)
def find_all(db: Session = Depends(get_db)):
    return RecommandationService(db).find_all()


@router.post(
    "/generer",
    response_model=list[RecommandationResponse],
    status_code=201,
    summary="Generer des recommandations pour un voyageur",
    description="Calcule les scores a partir des preferences du voyageur, des hebergements (MS1) et des avis (MS4), puis les enregistre. Le jeton JWT de l'appelant est propage aux appels inter-services.",
    response_description="Recommandations calculees et enregistrees, triees par score decroissant"
)
async def generer(request: Request, voyageurId: str, db: Session = Depends(get_db)):
    return await MoteurRecommandation(db).generer_pour_voyageur(
        voyageurId, request.headers.get("authorization"))


@router.get(
    "/voyageur/{voyageurId}",
    response_model=list[RecommandationResponse],
    summary="Lister les recommandations d'un voyageur",
    description="Recuperer les recommandations deja calculees pour un voyageur, triees par score decroissant.",
    response_description="Liste des recommandations du voyageur recuperee avec succes"
)
def find_by_voyageur(voyageurId: str, db: Session = Depends(get_db)):
    return RecommandationService(db).find_by_voyageur(voyageurId)


@router.post(
    "/{identifiant}/expliquer",
    response_model=ExplicationResponse,
    summary="Expliquer une recommandation par IA",
    description="Genere via Groq une justification en langage naturel : pourquoi cet hebergement correspond aux preferences du voyageur. Le jeton JWT de l'appelant est propage a MS1 pour recuperer les details de l'hebergement.",
    response_description="Explication textuelle de la recommandation"
)
async def expliquer(identifiant: int, request: Request, db: Session = Depends(get_db)):
    explication = await ExplicationService(db).expliquer(
        identifiant, request.headers.get("authorization"))
    return ExplicationResponse(idRecommendation=identifiant, explication=explication)


@router.get(
    "/{identifiant}",
    response_model=RecommandationResponse,
    summary="Rechercher une recommandation par ID",
    description="Recuperer les informations d'une recommandation a partir de son identifiant.",
    response_description="Recommandation recuperee avec succes"
)
def find_by_id(identifiant: int, db: Session = Depends(get_db)):
    return RecommandationService(db).find_by_id(identifiant)


@router.put(
    "/{identifiant}",
    response_model=RecommandationResponse,
    summary="Modifier une recommandation",
    description="Mettre a jour les informations d'une recommandation existante.",
    response_description="Recommandation modifiee avec succes"
)
def update(identifiant: int, dto: RecommandationRequest, db: Session = Depends(get_db)):
    return RecommandationService(db).update(identifiant, dto)


@router.delete(
    "/{identifiant}",
    status_code=204,
    response_class=Response,
    summary="Supprimer une recommandation",
    description="Supprimer une recommandation a partir de son identifiant.",
    response_description="Recommandation supprimee avec succes"
)
def delete(identifiant: int, db: Session = Depends(get_db)):
    RecommandationService(db).delete(identifiant)
    return Response(status_code=204)
