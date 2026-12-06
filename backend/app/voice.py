from __future__ import annotations

import io
import os
import wave

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import User

router = APIRouter(prefix="/api/voice", tags=["AI voice"])


class VoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1800)
    language: str = Field(default="bn-BD", pattern=r"^(bn-BD|en-US|en-IN)$")
    voice_name: str = Field(default="Kore", max_length=40)


@router.post("/synthesize")
def synthesize_answer(
    request: VoiceRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    """Synthesize a short answer with Gemini TTS on Google Cloud Vertex AI."""
    project = os.getenv("GOOGLE_CLOUD_PROJECT", "").strip()
    region = os.getenv("GOOGLE_CLOUD_REGION", "global").strip() or "global"
    if not project:
        raise HTTPException(
            status_code=503,
            detail=(
                "AI voice is not configured. Set GOOGLE_CLOUD_PROJECT and configure "
                "Google Cloud Application Default Credentials in backend/.env."
            ),
        )

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(vertexai=True, project=project, location=region)
        model = os.getenv("GEMINI_TTS_MODEL", "gemini-3.1-flash-tts-preview")
        response = client.models.generate_content(
            model=model,
            contents=f"Read the following text clearly and naturally. Preserve the exact meaning: {request.text}",
            config=types.GenerateContentConfig(
                speech_config=types.SpeechConfig(
                    language_code=request.language,
                    voice_config=types.VoiceConfig(
                        prebuilt_voice_config=types.PrebuiltVoiceConfig(
                            voice_name=request.voice_name
                        )
                    ),
                )
            ),
        )
        audio_data = None
        for candidate in (response.candidates or []):
            if candidate.content:
                for part in (candidate.content.parts or []):
                    if part.inline_data and part.inline_data.data:
                        audio_data = part.inline_data.data
                        break
            if audio_data:
                break
        if not audio_data:
            raise RuntimeError("No audio was returned by the speech model.")

        # Gemini TTS returns raw 24 kHz, mono, 16-bit PCM. Wrap it as a WAV file.
        output = io.BytesIO()
        with wave.open(output, "wb") as wav_file:
            wav_file.setnchannels(1)
            wav_file.setsampwidth(2)
            wav_file.setframerate(24000)
            wav_file.writeframes(audio_data)

        return Response(
            content=output.getvalue(),
            media_type="audio/wav",
            headers={"Cache-Control": "no-store"},
        )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Voice generation failed. Check Google Cloud project, Vertex AI access and credentials.",
        ) from exc
