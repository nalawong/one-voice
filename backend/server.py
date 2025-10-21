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
    allow_origins=["http://localhost:3000", "http://localhost:3001"], # Your Next.js app's origins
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
    import uuid
    import os
    
    # 1. Save uploaded files temporarily (with unique filename)
    os.makedirs("temp", exist_ok=True)
    
    # Detect file format from content type
    content_type = audio_input.content_type or "audio/wav"
    if "webm" in content_type:
        audio_filename = f"temp/temp_source_{uuid.uuid4().hex}.webm"
    else:
        audio_filename = f"temp/temp_source_{uuid.uuid4().hex}.wav"

    with open(audio_filename, "wb") as audio_buffer:
        shutil.copyfileobj(audio_input.file, audio_buffer)

    # 2. Process the audio
    output_filename = audio_processor.process_audio_lite(
            audio_path=audio_filename,
            pitch_shift_steps=pitch_shift_steps,
            formant_shift_factor=formant_shift_factor,
            tempo=tempo
        )

    # 3. Return the generated audio file
    response = FileResponse(output_filename, media_type="audio/wav")
    
    # 4. Cleanup - Remove the temp files
    try:
        os.remove(audio_filename)
    except Exception:
        pass

    return response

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

@app.post("/process_audio_advanced")
async def process_audio_advanced(
    diffusion_steps: int = Form(...),
    speed: float = Form(1.0),
    source_audio: UploadFile = File(...),
    reference_audio: Optional[UploadFile] = File(None)
):
    import uuid

    # 1. Save uploaded files temporarily (with unique filenames)
    source_audio_filename = f"temp_source_{uuid.uuid4().hex}.wav"
    ref_audio_filename = f"temp_reference_{uuid.uuid4().hex}.wav" if reference_audio else None

    with open(source_audio_filename, "wb") as source_buffer:
        shutil.copyfileobj(source_audio.file, source_buffer)

    if reference_audio:
        with open(ref_audio_filename, "wb") as ref_buffer:
            shutil.copyfileobj(reference_audio.file, ref_buffer)

    # 2. Process the audio using inference
    output_filename = inference.process_audio_advanced(
        source_path=source_audio_filename,
        ref_path=ref_audio_filename if reference_audio else None,
        diffusion_steps=diffusion_steps,
        speed=speed,
    )

    # 3. Return the generated audio file
    response = FileResponse(output_filename, media_type="audio/wav")
    
    # 4. Cleanup - Remove the temp files
    import os
    try:
        os.remove(source_audio_filename)
    except Exception:
        pass
    if reference_audio and ref_audio_filename:
        try:
            os.remove(ref_audio_filename)
        except Exception:
            pass

    return response