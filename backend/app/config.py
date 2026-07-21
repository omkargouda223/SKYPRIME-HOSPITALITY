from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    PROJECT_NAME: str = "Skyprime Hospitality API"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    DATABASE_URL: str = "postgresql://postgres:admin@localhost:5432/skyprime_db"
    
    SECRET_KEY: str
    COOKIE_SECURE: bool = False
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    SMTP_HOST: Optional[str] = "smtp.gmail.com"
    SMTP_PORT: Optional[int] = 587
    SMTP_USERNAME: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM: Optional[str] = None
    
    RAZORPAY_KEY_ID: Optional[str] = None
    RAZORPAY_KEY_SECRET: Optional[str] = None
    RAZORPAY_WEBHOOK_SECRET: Optional[str] = None
    
    FRONTEND_URL: str = "http://localhost:3000"
    ALLOWED_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001", "https://skyprimehospitality.com", "https://www.skyprimehospitality.com"]
    
    RATE_LIMIT_LOGIN: str = "5/minute"
    RATE_LIMIT_GENERAL: str = "100/minute"
    
    # GST Configuration
    GST_RATE: float = 18.0
    GST_COMPANY_STATE_CODE: str = "29"
    GST_COMPANY_GSTIN: str = "29AABCU9603R1ZM"
    GST_COMPANY_NAME: str = "Skyprime Hospitality Pvt Ltd"
    GST_COMPANY_ADDRESS: str = "Bengaluru, Karnataka"
    GST_SAC_CODE: str = "996331"
    
    ADMIN_ALERT_EMAIL: str = "skyprimehospitalityvip@gmail.com"
    
    USD_CONVERSION_RATE: float = 84.0

    # GeoNames (free nearest-airport API — register at https://www.geonames.org/login)
    GEONAMES_USERNAME: str = ""

    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
