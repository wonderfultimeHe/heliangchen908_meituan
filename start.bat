@echo off
chcp 65001 >nul
title 24001010908 何良辰 - 美团校园生活全栈服务 (8908)
cd /d "%~dp0backend"
echo 正在启动美团校园生活全栈服务：http://localhost:8908
call npm start
pause
