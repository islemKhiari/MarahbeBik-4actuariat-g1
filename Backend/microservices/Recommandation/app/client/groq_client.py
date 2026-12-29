import httpx
from app.config.settings import settings


class GroqClient:
    """Client HTTPX pour l'API Groq (compatible OpenAI chat completions)"""

    def __init__(self):
        self.base_url = settings.groq_url
        self.api_key = settings.groq_api_key
        self.model = settings.groq_model
        self.client = httpx.AsyncClient(timeout=30.0)

    @property
    def configured(self) -> bool:
        return bool(self.api_key)

    async def expliquer(self, prompt: str) -> str | None:
        """Envoie un prompt au modele et retourne le texte genere, None en cas d'erreur"""
        if not self.configured:
            print("GroqClient: GROQ_API_KEY non configuree")
            return None
        try:
            response = await self.client.post(
                f"{self.base_url}/chat/completions",
                headers={"Authorization": f"Bearer {self.api_key}"},
                json={
                    "model": self.model,
                    "messages": [
                        {
                            "role": "system",
                            "content": "Tu es un conseiller de voyage francophone. Reponds en 2 ou 3 phrases courtes, concretes et chaleureuses.",
                        },
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.4,
                    "max_tokens": 200,
                },
            )
            response.raise_for_status()
            return response.json()["choices"][0]["message"]["content"].strip()
        except (httpx.HTTPError, KeyError, IndexError) as e:
            print(f"Erreur GroqClient: {e}")
            return None

    async def close(self):
        await self.client.aclose()
