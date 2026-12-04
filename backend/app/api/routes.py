"""HTTP endpoints. The site works on ONE fixed regular expression (the assigned one)."""
from fastapi import APIRouter
from fastapi.responses import Response

from app.core.config import ASSIGNED_EXPRESSION, PROJECT_INFO
from app.models.schemas import CheckRequest, StringsRequest
from app.services.pipeline import assigned_pipeline, check_expression, validate_test_strings
from app.services.report import build_report_pdf
from app.services.serializers import result_to_dict, simulate_strings

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict:
    return {"status": "ok"}


@router.get("/project")
def project() -> dict:
    return {**PROJECT_INFO, "expression": ASSIGNED_EXPRESSION}


@router.post("/check")
def check(request: CheckRequest) -> dict:
    """Search bar: accepts only the project's expression (see check_expression)."""
    return {"ok": True, "expression": check_expression(request.expression)}


@router.get("/automata")
def automata() -> dict:
    """RE -> NFA -> DFA -> minimized DFA with all intermediate steps."""
    return result_to_dict(assigned_pipeline())


@router.post("/simulate")
def simulate(request: StringsRequest) -> dict:
    """Test strings on the NFA, DFA and minimized DFA."""
    validate_test_strings(request.strings)
    return {"results": simulate_strings(assigned_pipeline(), request.strings)}


@router.post("/report")
def report(request: StringsRequest) -> Response:
    """Generate the PDF report from real algorithm output."""
    validate_test_strings(request.strings)
    result = assigned_pipeline()
    pdf = build_report_pdf(result_to_dict(result), simulate_strings(result, request.strings))
    return Response(pdf, media_type="application/pdf",
                    headers={"Content-Disposition": 'attachment; filename="automata-studio-report.pdf"'})
