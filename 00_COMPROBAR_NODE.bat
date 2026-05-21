@echo off
title ParKing - Comprobar Node
cd /d "%~dp0"

echo.
echo Comprobando Node.js y npm...
echo.

node -v
if errorlevel 1 (
  echo.
  echo ERROR: Node.js no esta instalado o no esta en el PATH.
  echo Instala Node.js LTS en el ordenador de presentacion o lleva una version portable.
  pause
  exit /b 1
)

npm.cmd -v
if errorlevel 1 (
  echo.
  echo ERROR: npm no esta disponible.
  pause
  exit /b 1
)

echo.
echo OK: Node.js y npm estan disponibles.
echo.
pause
