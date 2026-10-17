"""Pydantic schemas for Citizen Tracking & Public Submission Simulation."""

from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class VerificationSeal(BaseModel):
    """Public digital cryptographic seal representation."""

    token_id: str
    hash_status: str
    issued_by: str


class CitizenTrackingResponse(BaseModel):
    """Citizen-facing privacy-preserving tracking view (Zero PII)."""

    model_config = ConfigDict(from_attributes=True)

    reference_id: str
    service_title: str
    applicant_alias: str
    submission_date: str
    statutory_sla: str
    current_stage: str
    estimated_disposition: str
    progress_percentage: int
    self_healing_status: str
    verification_seal: VerificationSeal


class CitizenSimulateSubmissionRequest(BaseModel):
    """Request payload for simulating a citizen service intake."""

    model_config = ConfigDict(extra="forbid")

    service_type: str = Field(..., min_length=3, description="Government service title")
    applicant_alias: str = Field(..., min_length=3, description="Synthetic fictional citizen alias")
    administrative_jurisdiction: str = Field(..., min_length=3, description="Administrative sub-division/district")
    mock_document_name: Optional[str] = Field(
        "demo_application_synthetic.pdf", description="Simulated mock document attachment"
    )
    is_synthetic_acknowledged: bool = Field(
        ..., description="Must acknowledge this is a synthetic demonstration with zero real PII"
    )


class CitizenSimulateSubmissionResponse(BaseModel):
    """Response returned upon successful synthetic citizen intake."""

    success: bool
    generated_reference_id: str
    assigned_stage: str
    intake_hash: str
    disclaimer: str
