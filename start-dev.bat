@echo off
echo Starting Forever E-Commerce application services...

start "Backend Server (Port 4000)" cmd /k "cd server && npm start"
start "Customer Frontend (Port 5173)" cmd /k "cd client && npm run dev"
start "Admin Panel (Port 5174)" cmd /k "cd admin && npm run dev"

echo.
echo All 3 services have been launched in separate windows:
echo - Backend API:        http://localhost:4000
echo - Customer Store:     http://localhost:5173
echo - Admin Dashboard:    http://localhost:5174
echo.
pause

