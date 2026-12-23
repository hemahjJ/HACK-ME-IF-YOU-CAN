"""Private Lab Control Plane service (Stage B interface & manifest validator).

Deploy on an isolated private management network; never expose directly to learners.
"""

import hmac
import os
from fastapi import FastAPI, Header, HTTPException, status
from pydantic import BaseModel, Field

app = FastAPI(title="HMIYC Private Lab Controller", version="1.0.0")

CONTROLLER_SECRET = os.getenv("LAB_CONTROLLER_SECRET", "dev-only-controller-secret-change-me")


class LabManifest(BaseModel):
    profile_id: str
    image_digest: str
    isolation_tier: str = Field(pattern=r"^(simulated|sandbox|microvm)$")
    cpu_limit: str
    memory_limit: str
    pids_limit: int = Field(ge=16, le=256)
    egress_policy: str = Field(pattern=r"^deny-by-default$")
    privileged: bool = False
    host_network: bool = False
    host_pid: bool = False


def _verify_service_auth(x_controller_token: str | None) -> None:
    if not x_controller_token or not hmac.compare_digest(x_controller_token, CONTROLLER_SECRET):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid service token.")


@app.get("/health")
def health():
    return {"status": "ok", "mode": "stage-a-interface"}


@app.post("/internal/validate-manifest")
def validate_manifest(
    manifest: LabManifest,
    x_controller_token: str | None = Header(default=None),
):
    _verify_service_auth(x_controller_token)
    if manifest.privileged or manifest.host_network or manifest.host_pid:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Privileged, host_network, and host_pid containers are strictly prohibited.",
        )
    return {"valid": True, "profile_id": manifest.profile_id}
