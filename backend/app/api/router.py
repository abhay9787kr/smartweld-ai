"""Top-level API v1 router registration."""

from fastapi import APIRouter

from app.api.routes.health import router as health_router
from app.api.routes.joints import router as joints_router
from app.api.routes.machines import router as machines_router
from app.api.routes.ships import router as ships_router
from app.api.routes.stations import router as stations_router
from app.api.routes.welders import router as welders_router
from app.api.routes.wps import router as wps_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(ships_router)
api_router.include_router(stations_router)
api_router.include_router(welders_router)
api_router.include_router(machines_router)
api_router.include_router(wps_router)
api_router.include_router(joints_router)
