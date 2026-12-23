@echo off
setlocal
chcp 65001 >nul
title SIFIRA VUR - DEMO (sahte izleyiciler / fake viewers)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto nonode

if not exist "node_modules\tiktok-live-connector" (
  echo Ilk kurulum: gerekli paketler indiriliyor... / First run: installing packages...
  call npm ci --omit=dev --no-audit --no-fund
  if errorlevel 1 goto npmfail
)

node server\serve.js --demo %*
echo.
echo Oyun sunucusu kapandi. / Game server stopped.
pause
exit /b

:nonode
echo.
echo  [HATA] Node.js bulunamadi. Lutfen Node.js 20 veya ustunu kurun (LTS):
echo  [ERROR] Node.js not found. Please install Node.js 20 or newer (LTS):
echo.
echo      https://nodejs.org
echo.
echo  Kurduktan sonra bu dosyayi tekrar cift tiklayin.
echo  After installing, double-click this file again.
echo.
pause
exit /b 1

:npmfail
echo.
echo  [HATA] Paketler kurulamadi. Internet baglantinizi kontrol edin.
echo  [ERROR] Package install failed. Check your internet connection.
pause
exit /b 1
