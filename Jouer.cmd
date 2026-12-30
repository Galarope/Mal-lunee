@echo off
rem Ouvre le jeu dans le navigateur par defaut. Aucune installation.
if not exist "%~dp0dist\index.html" (
  echo Le fichier dist\index.html est introuvable.
  echo Pour le reconstruire : npm install puis npm run build
  pause
  exit /b 1
)
start "" "%~dp0dist\index.html"
