from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..auth import get_current_user
from ..database import get_db
from ..models import ResearchReport, User
from ..schemas import ReportGenerateRequest, ReportOut
from ..services.report_generator import generate_research_report

router = APIRouter(prefix="/api/reports", tags=["Research Reports"])


@router.get("", response_model=list[ReportOut])
def list_reports(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(ResearchReport)
        .filter(ResearchReport.user_id == current_user.id)
        .order_by(ResearchReport.created_at.desc())
        .all()
    )


@router.post("/generate", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
def create_report(
    payload: ReportGenerateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        generated = generate_research_report(payload.symbol, analyst_notes=payload.analyst_notes)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Report generation failed: {exc}")

    report = ResearchReport(
        user_id=current_user.id,
        symbol=generated["symbol"],
        title=generated["title"],
        rating=generated["rating"],
        summary=generated["summary"],
        content_markdown=generated["content_markdown"],
        snapshot_json=generated["snapshot_json"],
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("/{report_id}", response_model=ReportOut)
def get_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = (
        db.query(ResearchReport)
        .filter(ResearchReport.id == report_id, ResearchReport.user_id == current_user.id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.delete("/{report_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = (
        db.query(ResearchReport)
        .filter(ResearchReport.id == report_id, ResearchReport.user_id == current_user.id)
        .first()
    )
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    db.delete(report)
    db.commit()
