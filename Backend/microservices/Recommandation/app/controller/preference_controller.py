
from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session
from app.config.database import get_db
from app.dto.preference_dto import PreferenceRequest, PreferenceResponse
from app.service.preference_service import PreferenceService

router = APIRouter(
    prefix="/api/preferences",
    tags=["Preference"]
)


@router.post(
    "",
    response_model=PreferenceResponse,
    status_code=201,
    summary="Creer une preference",
    description="Ajouter une nouvelle preference.",
    response_description="Preference creee avec succes"
)
def create(dto: PreferenceRequest, db: Session = Depends(get_db)):
    return PreferenceService(db).create(dto)


@router.get(
    "",
    response_model=list[PreferenceResponse],
    summary="Lister les preferences",
    description="Recuperer la liste de toutes les preferences.",
    response_description="Liste des preferences recuperee avec succes"
)
def find_all(db: Session = Depends(get_db)):
    return PreferenceService(db).find_all()


@router.get(
    "/{identifiant}",
    response_model=PreferenceResponse,
    summary="Rechercher une preference par ID",
    description="Recuperer les informations d'une preference a partir de son identifiant.",
    response_description="Preference recuperee avec succes"
)
def find_by_id(identifiant: int, db: Session = Depends(get_db)):
    return PreferenceService(db).find_by_id(identifiant)


@router.put(
    "/{identifiant}",
    response_model=PreferenceResponse,
    summary="Modifier une preference",
    description="Mettre a jour les informations d'une preference existante.",
    response_description="Preference modifiee avec succes"
)
def update(identifiant: int, dto: PreferenceRequest, db: Session = Depends(get_db)):
    return PreferenceService(db).update(identifiant, dto)


@router.delete(
    "/{identifiant}",
    status_code=204,
    response_class=Response,
    summary="Supprimer une preference",
    description="Supprimer une preference a partir de son identifiant.",
    response_description="Preference supprimee avec succes"
)
def delete(identifiant: int, db: Session = Depends(get_db)):
    PreferenceService(db).delete(identifiant)
    return Response(status_code=204)
