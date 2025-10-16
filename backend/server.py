from fastapi import FastAPI, File, Form, UploadFile
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
import shutil
from src import audio_processor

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

@app.post("/process_audio")
async def process_audio(
    diffusion_steps: int = Form(...),
    speed: float = Form(...),
    audio_input_1: UploadFile = File(...),
    audio_input_2: UploadFile = File(None)
):
    # 1. Save uploaded files temporarily
    with open("temp_audio_1.wav", "wb") as buffer:
        shutil.copyfileobj(audio_input_1.file, buffer)

    temp_audio_2_path = None
    if audio_input_2:
        temp_audio_2_path = "temp_audio_2.wav"
        with open(temp_audio_2_path, "wb") as buffer:
            shutil.copyfileobj(audio_input_2.file, buffer)

    # 2. Process the audio
    output_filename = audio_processor.process(
            audio_path_1="temp_audio_1.wav",
            audio_path_2=temp_audio_2_path,
            steps=diffusion_steps,
            speed=speed
        )

    # 3. Return the generated audio file
    return FileResponse(output_filename, media_type="audio/wav")

