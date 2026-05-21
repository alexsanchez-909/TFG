@echo off
title ParKing - Backend
cd /d "%~dp0back"

if not exist ".env" (
  echo.
  echo ERROR: falta back\.env
  echo Copia back\.env.example como back\.env y configura la conexion a MongoDB.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo.
  echo No existe back\node_modules. Instalando dependencias...
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo ERROR instalando dependencias del backend.
    pause
    exit /b 1
  )
)

echo.
echo Backend arrancando en http://localhost:4000
echo Deja esta ventana abierta durante la presentacion.
echo.
call npm.cmd run dev
pause
