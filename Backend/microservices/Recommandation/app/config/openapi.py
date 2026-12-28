
import os

from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi


def configure_openapi(app: FastAPI):

    def custom_openapi():

        if app.openapi_schema:
            return app.openapi_schema

        schema = get_openapi(
            title=app.title,
            version=app.version,
            description=app.description,
            routes=app.routes
        )

        # Recuperation du port de l'instance
        port = os.getenv("SERVER_PORT", "8086")

        # Serveurs Swagger pour les API metier
        schema["servers"] = [
            {
                "url": "http://localhost:8089",
                "description": "API Gateway"
            },
            {
                "url": f"http://localhost:{port}",
                "description": "Local"
            }
        ]

        # Schema de securite Bearer JWT (Keycloak)
        components = schema.setdefault("components", {})
        security_schemes = components.setdefault("securitySchemes", {})
        security_schemes["bearerAuth"] = {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT"
        }
        schema["security"] = [{"bearerAuth": []}]

        # Serveurs specifiques pour Health et Info (publics, sans JWT)
        for path in ("/actuator/health", "/actuator/info"):

            operation = schema.get("paths", {}).get(path, {}).get("get")

            if operation is not None:
                operation["security"] = []
                operation["servers"] = [
                    {
                        "url": "http://localhost:8089/ms5",
                        "description": "API Gateway - MS5"
                    },
                    {
                        "url": f"http://localhost:{port}",
                        "description": "Local"
                    }
                ]

        # La validation est convertie en HTTP 400
        # par le GlobalExceptionHandler.
        for path in schema.get("paths", {}).values():
            for operation in path.values():
                if isinstance(operation, dict):
                    responses = operation.get("responses", {})

                    if "422" in responses:
                        responses.pop("422")
                        responses["400"] = {
                            "description": "Validation failed",
                            "content": {
                                "application/problem+json": {
                                    "schema": {
                                        "type": "object"
                                    }
                                }
                            }
                        }

        app.openapi_schema = schema
        return schema

    app.openapi = custom_openapi
