@echo off
title ParKing - Frontend
cd /d "%~dp0front"

if not exist "node_modules" (
  echo.
  echo No existe front\node_modules. Instalando dependencias...
  call npm.cmd install
  if errorlevel 1 (
    echo.
    echo ERROR instalando dependencias del frontend.
    pause
    exit /b 1
  )
)

echo.
echo Frontend arrancando en http://localhost:5173
echo Deja esta ventana abierta durante la presentacion.
echo.
call npm.cmd run dev -- --host localhost --port 5173
pause
