import httpx
from typing import List, Optional
from app.config.settings import settings

class HebergementClient:
    """Client HTTPX pour communiquer avec MS1 (Hebergement)"""
    
    def __init__(self, token: Optional[str] = None):
        self.base_url = settings.ms1_url
        self._headers = {"Authorization": token} if token else {}
        self.client = httpx.AsyncClient(timeout=30.0)
    
    async def get_maison(self, maison_id: int) -> Optional[dict]:
        """Récupérer une maison par ID"""
        try:
            response = await self.client.get(f"{self.base_url}/api/maisons/{maison_id}", headers=self._headers)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            print(f"Erreur lors de la récupération de la maison {maison_id}: {e}")
            return None
    
    async def get_maisons(self, ville: Optional[str] = None, 
                         capacite: Optional[int] = None,
                         budget_max: Optional[float] = None) -> List[dict]:
        """Récupérer les maisons avec filtres"""
        try:
            params = {}
            if ville:
                params["ville"] = ville
            if capacite:
                params["capacite"] = capacite
            if budget_max:
                params["budgetMax"] = budget_max
            
            response = await self.client.get(f"{self.base_url}/api/maisons", params=params, headers=self._headers)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            print(f"Erreur lors de la récupération des maisons: {e}")
            return []
    
    async def get_chambre(self, chambre_id: int) -> Optional[dict]:
        """Récupérer une chambre par ID"""
        try:
            response = await self.client.get(f"{self.base_url}/api/chambres/{chambre_id}", headers=self._headers)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            print(f"Erreur lors de la récupération de la chambre {chambre_id}: {e}")
            return None
    
    async def get_chambres_par_maison(self, maison_id: int) -> List[dict]:
        """Récupérer les chambres d'une maison"""
        try:
            response = await self.client.get(f"{self.base_url}/api/maisons/{maison_id}/chambres", headers=self._headers)
            response.raise_for_status()
            return response.json()
        except httpx.HTTPError as e:
            print(f"Erreur lors de la récupération des chambres de la maison {maison_id}: {e}")
            return []
    
    async def close(self):
        """Fermer le client HTTP"""
        await self.client.aclose()
