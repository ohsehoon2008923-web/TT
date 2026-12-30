@echo off
chcp 65001 >nul
if not exist C:\kakaobot mkdir C:\kakaobot
xcopy /E /I /Y "%~dp0*" C:\kakaobot >nul
cd /d C:\kakaobot
call npm install
if errorlevel 1 (echo Node.js 를 먼저 설치하세요 & pause & exit /b 1)
echo 설치 완료: C:\kakaobot 의 start.bat 을 실행하세요
pause
