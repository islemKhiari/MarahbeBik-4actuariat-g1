import os
from dataclasses import dataclass

@dataclass(frozen=True)
class Settings:
    app_name: str = "Recommandation"
    port: int = 8086
    host: str = "127.0.0.1"
    database_url: str = "postgresql+psycopg://postgres:VOTRE_MOT_DE_PASSE@localhost:5432/recommandation_db"
    eureka_enabled: bool = True
    eureka_url: str = "http://localhost:8761/eureka/"
    ms1_url: str = "http://localhost:8082"
    ms4_url: str = "http://localhost:8085"
    groq_api_key: str = ""
    groq_url: str = "https://api.groq.com/openai/v1"
    groq_model: str = "openai/gpt-oss-20b"
    rabbitmq_enabled: bool = True
    rabbitmq_host: str = "localhost"
    rabbitmq_port: int = 5672
    rabbitmq_username: str = "guest"
    rabbitmq_password: str = "guest"

    @classmethod
    def from_env(cls):
        return cls(
            app_name=os.getenv("APP_NAME", "Recommandation"),
            port=int(os.getenv("SERVER_PORT", "8086")),
            host=os.getenv("INSTANCE_HOST", "127.0.0.1"),
            database_url=os.getenv("DATABASE_URL", cls.database_url),
            eureka_enabled=os.getenv("EUREKA_ENABLED", "true").lower() == "true",
            eureka_url=os.getenv("EUREKA_URL", cls.eureka_url),
            ms1_url=os.getenv("MS1_URL", cls.ms1_url),
            ms4_url=os.getenv("MS4_URL", cls.ms4_url),
            groq_api_key=os.getenv("GROQ_API_KEY", cls.groq_api_key),
            groq_url=os.getenv("GROQ_URL", cls.groq_url),
            groq_model=os.getenv("GROQ_MODEL", cls.groq_model),
            rabbitmq_enabled=os.getenv("RABBITMQ_ENABLED", "true").lower() == "true",
            rabbitmq_host=os.getenv("RABBITMQ_HOST", cls.rabbitmq_host),
            rabbitmq_port=int(os.getenv("RABBITMQ_PORT", str(cls.rabbitmq_port))),
            rabbitmq_username=os.getenv("RABBITMQ_USERNAME", cls.rabbitmq_username),
            rabbitmq_password=os.getenv("RABBITMQ_PASSWORD", cls.rabbitmq_password),
        )

settings = Settings.from_env()
