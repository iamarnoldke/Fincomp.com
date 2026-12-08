from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str

    cors_origins: str = "http://localhost:4200,https://fincom-five.vercel.app"

    jwt_secret_key: str = "change-me-in-.env"
    jwt_algorithm: str = "HS256"
   
    jwt_expire_minutes: int = 60 * 24 * 30  # 30 days

    frontend_url: str = "http://localhost:4200"
    reset_token_minutes: int = 30

    brevo_api_key: str = ""
    mail_from_email: str = ""
    mail_from_name: str = "Fincomp"
    #  Bank of Uganda import 
    # Secret the weekly job sends in X-Cron-Secret. Empty = endpoint disabled.
    cron_secret: str = ""


    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",")]


settings = Settings()