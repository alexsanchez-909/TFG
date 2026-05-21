@echo off
title ParKing - Instalar dependencias
cd /d "%~dp0"

echo.
echo Instalando dependencias del backend...
cd /d "%~dp0back"
call npm.cmd install
if errorlevel 1 (
  echo.
  echo ERROR instalando dependencias del backend.
  pause
  exit /b 1
)

echo.
echo Instalando dependencias del frontend...
cd /d "%~dp0front"
call npm.cmd install
if errorlevel 1 (
  echo.
  echo ERROR instalando dependencias del frontend.
  pause
  exit /b 1
)

echo.
echo Dependencias listas.
pause
