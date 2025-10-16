from fastapi import FastAPI, File, Form, UploadFile
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
from src import audio_processor
from src import inference
from pydantic import BaseModel
from typing import Optional

app = FastAPI()

# --- IMPORTANT: Add CORS Middleware ---
# This allows your Next.js app (running on a different port)
# to communicate with your Python backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"], # Your Next.js app's origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def read_root():
    return {"message": "Welcome to the Voice Masking API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/process_audio_lite")
async def process_audio_lite(
    pitch_shift_steps: int = Form(...),
    formant_shift_factor: float = Form(...),
    tempo: float = Form(...),
    audio_input: UploadFile = File(...),
):
    # 1. Save uploaded files temporarily
    with open("temp_audio_1.wav", "wb") as buffer:
        shutil.copyfileobj(audio_input.file, buffer)

    # 2. Process the audio
    output_filename = audio_processor.process_audio_lite(
            audio_path="temp_audio.wav",
            pitch_shift_steps=pitch_shift_steps,
            formant_shift_factor=formant_shift_factor,
            tempo=tempo
        )

    # 3. Return the generated audio file
    return FileResponse(output_filename, media_type="audio/wav")

# @app.post("/process_audio_advanced")
# async def process_audio_advanced(
#     diffusion_steps: int,
#     speed: float,
#     source_audio_path: str,
#     ref_audio_path: str
# ):
#     # 1. Save uploaded files temporarily
#     with open(source_audio_path, "wb") as buffer:
#         shutil.copyfileobj(source_audio_path.file, buffer)

#     if ref_audio_path:
#         with open(ref_audio_path, "wb") as buffer:
#             shutil.copyfileobj(ref_audio_path.file, buffer)

#     # 2. Process the audio
#     output_filename = inference.process_audio_advanced(
#             source_path=source_audio_path,
#             ref_path=ref_audio_path,
#             diffusion_steps=diffusion_steps,
#             # speed=speed
#         )

#     # 3. Return the generated audio file
#     return FileResponse(output_filename, media_type="audio/wav")
class AudioPayload(BaseModel):
    diffusion_steps: int
    source_audio_path: str
    ref_audio_path: Optional[str] = None

@app.post("/process_audio_advanced")
async def process_audio_advanced(payload: AudioPayload):
    # 1. Pass the file paths directly to the inference function
    print("payload", payload)
    output_filename = inference.process_audio_advanced(
        source_path=payload.source_audio_path,
        ref_path=payload.ref_audio_path,
        diffusion_steps=payload.diffusion_steps,
        # speed=payload.speed
    )

    # 2. Return the generated audio file
    return FileResponse(output_filename, media_type="audio/wav")