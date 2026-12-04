"""FastAPI application entry point:  uvicorn app.main:app --reload"""
import logging
from pathlib import Path

from fastapi import FastAPI, Request # type: ignore
from fastapi.exceptions import RequestValidationError # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore
from fastapi.responses import JSONResponse # pyright: ignore[reportMissingImports]
from fastapi.staticfiles import StaticFiles # type: ignore
from starlette.exceptions import HTTPException as StarletteHTTPException # type: ignore

from app.api.routes import router
from app.core.config import CORS_ORIGINS
from app.core.errors import AutomataError, RegexSyntaxError, UnsupportedExpressionError

logger = logging.getLogger("automata-studio")

app = FastAPI(title="Automata Studio API", version="1.0.0",
              description="RE → NFA → DFA (subset construction) → minimized DFA (table-filling).")
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
app.include_router(router)


def _error(status: int, kind: str, message: str, **extra) -> JSONResponse:
    """All errors share one shape:  {"error": {"type", "message", ...}}"""
    return JSONResponse(status_code=status, content={"error": {"type": kind, "message": message, **extra}})


@app.exception_handler(RegexSyntaxError)
async def syntax_error_handler(_: Request, exc: RegexSyntaxError) -> JSONResponse:
    return _error(400, "syntax_error", exc.message, position=exc.position, length=exc.length)


@app.exception_handler(UnsupportedExpressionError)
async def unsupported_handler(_: Request, exc: UnsupportedExpressionError) -> JSONResponse:
    return _error(400, "unsupported_expression", str(exc))


@app.exception_handler(AutomataError)
async def automata_error_handler(_: Request, exc: AutomataError) -> JSONResponse:
    return _error(400, "automata_error", str(exc))


@app.exception_handler(RequestValidationError)
async def validation_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0] if exc.errors() else {}
    where = ".".join(str(p) for p in first.get("loc", [])[1:])
    return _error(422, "invalid_request", f"Invalid request ({where}): {first.get('msg', 'bad input')}")


@app.exception_handler(Exception)
async def unexpected_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error", exc_info=exc)
    return _error(500, "internal_error", "Unexpected server error. Please check the backend console.")


# Optional: serve the production frontend build (npm run build) from the same server.
_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _dist.is_dir():
    class SPAStaticFiles(StaticFiles):
        """Unknown paths (e.g. /minimization after a page refresh) get index.html so React Router can handle them."""

        async def get_response(self, path, scope):
            try:
                return await super().get_response(path, scope)
            except StarletteHTTPException as exc:
                if exc.status_code != 404 or path.startswith("api"):
                    raise
                return await super().get_response("index.html", scope)

    app.mount("/", SPAStaticFiles(directory=_dist, html=True), name="frontend")
