import httpx
from typing import Optional
from app.config.settings import settings

class AvisClient:
    """Client HTTPX pour communiquer avec MS4 (Avis)"""
    
    def __init__(self, token: Optional[str] = None):
        self.base_url = settings.ms4_url
        self._headers = {"Authorization": token} if token else {}
        self.client = httpx.AsyncClient(timeout=30.0)
    
    async def get_moyenne_note_maison(self, maison_id: int) -> Optional[float]:
        """Récupérer la moyenne des notes d'une maison"""
        try:
            response = await self.client.get(f"{self.base_url}/api/avis/maison/{maison_id}/moyenne", headers=self._headers)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            print(f"Erreur lors de la récupération de la moyenne pour la maison {maison_id}: {e}")
            return None
    
    async def get_avis_par_maison(self, maison_id: int) -> list:
        """Récupérer les avis publiés d'une maison"""
        try:
            response = await self.client.get(f"{self.base_url}/api/avis/maison/{maison_id}", headers=self._headers)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            print(f"Erreur lors de la récupération des avis de la maison {maison_id}: {e}")
            return []
    
    async def close(self):
        """Fermer le client HTTP"""
        await self.client.aclose()
