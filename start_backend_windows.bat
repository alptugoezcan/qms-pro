@echo off
echo QMS Pro AI Backend Proxy baslatiliyor...
cd /d "%~dp0server"
if not exist .env (
  copy .env.example .env
  echo.
  echo .env dosyasi olusturuldu. Lutfen server\.env dosyasina API anahtarini yaz.
  echo Sonra bu dosyayi tekrar calistir.
  pause
  exit /b
)
npm install
npm start
pause
