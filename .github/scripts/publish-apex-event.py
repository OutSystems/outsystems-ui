#!/usr/bin/env python3
"""Publish one signed event to the APEx github-actions source.

Same envelope and signature as atlas-agentic-platform's call-apex-agent publisher.
This repository is public, so it cannot call that reusable workflow. The HMAC key
stays in the APEX_WEBHOOK_TOKEN secret. It is never printed.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import sys
import urllib.error
import urllib.request
import uuid
from collections.abc import Mapping
from typing import Any

PUBLISH_TIMEOUT_SECONDS = 30
WEBHOOK_URL = "https://apex.atlas.outsystemscloudrd.net/events/github-actions"


def encode(payload: Mapping[str, Any]) -> bytes:
    """Serialise a body. The bytes that get signed must be the bytes that get sent."""
    return json.dumps(payload, separators=(",", ":")).encode()


def sign(token: str, body: bytes) -> str:
    return hmac.new(token.encode(), body, hashlib.sha256).hexdigest()


def build_envelope(event_type: str, data: Mapping[str, Any], request_id: str) -> dict[str, Any]:
    """event_type is merged into data: the github-actions source reads data.event_type."""
    return {
        "event": os.environ.get("GITHUB_EVENT_NAME", ""),
        "repository": os.environ.get("GITHUB_REPOSITORY", ""),
        "commit": os.environ.get("GITHUB_SHA", ""),
        "ref": os.environ.get("GITHUB_REF", ""),
        "head": os.environ.get("GITHUB_HEAD_REF", ""),
        "workflow": os.environ.get("GITHUB_WORKFLOW", ""),
        "requestID": request_id,
        "data": {**data, "event_type": event_type},
    }


def post_signed(url: str, token: str, payload: Mapping[str, Any]) -> tuple[int, str]:
    body = encode(payload)
    request = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={"Content-Type": "application/json", "X-Hub-Signature-256": f"sha256={sign(token, body)}"},
    )
    try:
        with urllib.request.urlopen(request, timeout=PUBLISH_TIMEOUT_SECONDS) as response:
            return response.status, response.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8", "replace")
    except Exception:
        return 0, ""


def main() -> int:
    token = os.environ.get("APEX_WEBHOOK_TOKEN", "")
    event_type = os.environ.get("APEX_EVENT_TYPE", "").strip()
    raw_data = os.environ.get("APEX_DATA", "{}")
    url = os.environ.get("APEX_WEBHOOK_URL", WEBHOOK_URL)

    if not token:
        print(
            "::error::APEX_WEBHOOK_TOKEN is empty. An organisation admin must grant that secret to OutSystems/outsystems-ui.",
            file=sys.stderr,
        )
        return 1
    if not event_type:
        print("::error::APEX_EVENT_TYPE is empty, so no APEx trigger can match this event.", file=sys.stderr)
        return 1
    try:
        data = json.loads(raw_data)
    except ValueError as exc:
        print(f"::error::APEX_DATA is not valid JSON ({exc}).", file=sys.stderr)
        return 1
    if not isinstance(data, dict) or "event_type" in data:
        print("::error::APEX_DATA must be a JSON object and must not contain event_type.", file=sys.stderr)
        return 1

    envelope = build_envelope(event_type, data, str(uuid.uuid4()))
    print(f"APEx event type: {event_type}")
    print(f"APEx event data: {json.dumps(envelope['data'], separators=(',', ':'))}")

    code, payload = post_signed(url, token, envelope)
    if code == 0:
        print(f"::error::Could not reach APEx at {url}.", file=sys.stderr)
        return 1
    if code == 401:
        print("::error::APEx rejected the signature (401). APEX_WEBHOOK_TOKEN does not match this source.", file=sys.stderr)
        return 1
    if code == 404:
        print(f"::error::APEx has no event source at {url} (404).", file=sys.stderr)
        return 1
    if code != 202:
        print(f"::error::APEx refused the event (HTTP {code}): {payload}", file=sys.stderr)
        return 1

    try:
        event_id = str(json.loads(payload).get("id", ""))
    except ValueError:
        event_id = ""
    if not event_id:
        print(f"::error::APEx accepted the event (202) but returned no id: {payload}", file=sys.stderr)
        return 1

    print(f"APEx accepted event {event_id}")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as handle:
            handle.write(f"### APEx event `{event_id}` published\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
