import logging
from fastapi import Depends, HTTPException, Request, Security, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

logger = logging.getLogger(__name__)

# auto_error=False pour retourner 401 (et non 403) quand le token est absent
bearer_scheme = HTTPBearer(auto_error=False)

# Cache simple des clients JWKS par URL (un seul appel reseau mis en cache)
_jwk_clients: dict[str, object] = {}


def _get_jwk_client(jwk_set_uri: str):
    import jwt

    client = _jwk_clients.get(jwk_set_uri)
    if client is None:
        client = jwt.PyJWKClient(jwk_set_uri)
        _jwk_clients[jwk_set_uri] = client
    return client


def decode_token(token: str, settings) -> dict:
    """Verifie la signature, l'expiration et l'issuer du JWT Keycloak (RS256)."""
    import jwt

    try:
        signing_key = _get_jwk_client(settings.keycloak_jwk_set_uri).get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            issuer=settings.keycloak_issuer_uri,
            options={"verify_aud": False},
        )
    except jwt.PyJWKClientConnectionError as exc:
        logger.error("Keycloak inaccessible (%s): %s", settings.keycloak_jwk_set_uri, exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Keycloak indisponible",
        )
    except jwt.PyJWTError as exc:
        logger.warning("Token JWT invalide: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token JWT invalide ou expire",
            headers={"WWW-Authenticate": "Bearer"},
        )


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Security(bearer_scheme),
) -> dict:
    """Extrait l'utilisateur et ses roles realm_access.roles (equivalent KeycloakRoleConverter)."""
    settings = request.app.state.settings
    if not settings.security_enabled:
        return {"preferred_username": "dev", "roles": ["VOYAGEUR", "HOTE", "ADMIN"]}

    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token Bearer manquant",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = decode_token(credentials.credentials, settings)
    realm_access = payload.get("realm_access") or {}
    roles = realm_access.get("roles") if isinstance(realm_access, dict) else []

    return {
        "preferred_username": payload.get("preferred_username"),
        "sub": payload.get("sub"),
        "roles": list(roles) if isinstance(roles, list) else [],
    }


def require_roles(*allowed_roles: str):
    """Equivalent simple de @PreAuthorize(\"hasAnyRole(...)\")."""

    def checker(user: dict = Depends(get_current_user)) -> dict:
        if not any(role in user["roles"] for role in allowed_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Acces refuse : role insuffisant",
            )
        return user

    return checker
