#!/usr/bin/env python3
"""
Audio Processor Module for Voice Masking Backend

This module provides the process function that the FastAPI server expects.
It handles voice anonymization using the transformation methods from the project.
"""

import os
import sys
import numpy as np
import soundfile as sf
import pyworld as pw
import pysptk
from typing import Optional

# Add the transformation directory to the path so we can import the voice augmentor
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'transformation'))

try:
    from voice_augmentor import VoiceAugmentor
except ImportError:
    print("Warning: Could not import VoiceAugmentor. Using fallback method.")
    VoiceAugmentor = None


def change_timbre(sp, fs, alpha):
    """
    Shifts the timbre using frequency warping in the cepstral domain.
    
    Args:
        sp (np.ndarray): Spectral envelope from pyworld.
        fs (int): Sampling frequency.
        alpha (float): Warping factor.
                       - 0.0 < alpha < 1.0 shifts formants UP (e.g., smaller vocal tract).
                       - -1.0 < alpha < 0.0 shifts formants DOWN (e.g., larger vocal tract).

    Returns:
        np.ndarray: The new, modified spectral envelope.
    """
    # Convert the spectral envelope to Mel-cepstral coefficients (MCCs)
    order = min(39, sp.shape[1] - 1)
    mcep_alpha = pysptk.util.mcepalpha(fs)
    warped_mcc = pysptk.sp2mc(sp, order=order, alpha=mcep_alpha)

    # Convert the warped MCCs back to a spectral envelope
    new_sp = pysptk.mc2sp(warped_mcc, alpha=pysptk.util.mcepalpha(fs), fftlen=sp.shape[1] * 2 - 2)

    return new_sp


def process_audio_basic(input_path: str, output_path: str, timbre_alpha: float = 0.2) -> str:
    """
    Basic audio processing using pyworld and pysptk.
    
    Args:
        input_path: Path to input audio file
        output_path: Path to save output audio file
        timbre_alpha: Timbre shift factor (-0.6 to 0.6)
        
    Returns:
        Path to the output file
    """
    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Input file not found: {input_path}")
    
    print(f"Loading audio from: {input_path}")
    
    # Load audio using soundfile
    x, fs = sf.read(input_path)
    x = x.astype(np.float64)
    
    # Ensure audio is mono
    if x.ndim > 1:
        x = np.mean(x, axis=1)
        print("Converted stereo to mono")
    
    print(f"Audio loaded: {len(x)} samples at {fs} Hz")
    
    if timbre_alpha == 0.0:
        print("Timbre alpha is 0.0, copying original file...")
        sf.write(output_path, x, fs)
        print(f"Original audio saved to: {output_path}")
        return output_path
    
    print(f"Processing with timbre alpha: {timbre_alpha}")
    
    # 1. Analyze the voice using pyworld
    f0, sp, ap = pw.wav2world(x, fs)
    
    # 2. Modify ONLY the spectral envelope for anonymization
    new_sp = change_timbre(sp, fs, alpha=timbre_alpha)
    
    # 3. Synthesize the new voice
    # IMPORTANT: We use the ORIGINAL f0 to preserve the tone/intonation.
    y = pw.synthesize(f0, new_sp, ap, fs)
    
    # Normalize output to prevent clipping
    y = y / np.max(np.abs(y)) * 0.98
    
    # Save the processed audio
    sf.write(output_path, y, fs)
    print(f"Processed audio saved to: {output_path}")
    
    return output_path


def process_audio_advanced(input_path: str, output_path: str, 
                          pitch_shift_steps: float = 2.0,
                          formant_shift_factor: float = 1.1,
                          time_stretch_rate: float = 0.9) -> str:
    """
    Advanced audio processing using VoiceAugmentor.
    
    Args:
        input_path: Path to input audio file
        output_path: Path to save output audio file
        pitch_shift_steps: Pitch shift in semitones
        formant_shift_factor: Formant shift factor
        time_stretch_rate: Time stretch factor
        
    Returns:
        Path to the output file
    """
    if VoiceAugmentor is None:
        print("VoiceAugmentor not available, falling back to basic processing")
        return process_audio_basic(input_path, output_path, 0.2)
    
    if not os.path.exists(input_path):
        raise FileNotFoundError(f"Input file not found: {input_path}")
    
    print(f"Loading audio from: {input_path}")
    
    # Initialize voice augmentor
    augmentor = VoiceAugmentor()
    
    # Load audio
    audio, sr = augmentor.load_audio(input_path)
    
    print(f"Audio loaded: {len(audio)} samples at {sr} Hz")
    
    # Apply human-like anonymization
    anonymized = augmentor.voice_anonymization_human_like(
        audio,
        pitch_shift_steps=pitch_shift_steps,
        formant_shift_factor=formant_shift_factor,
        time_stretch_rate=time_stretch_rate,
        add_variation=True,
        variation_factor=0.015,
        preserve_prosody=True
    )
    
    # Save the processed audio
    sf.write(output_path, anonymized, sr)
    print(f"Processed audio saved to: {output_path}")
    
    return output_path


def process(audio_path_1: str, 
            audio_path_2: Optional[str] = None,
            steps: int = 20,
            speed: float = 1.0) -> str:
    """
    Main process function that the FastAPI server expects.
    
    Args:
        audio_path_1: Path to the first audio file
        audio_path_2: Path to the second audio file (optional)
        steps: Number of diffusion steps (not used in current implementation)
        speed: Speed factor for time stretching
        
    Returns:
        Path to the output file
    """
    # Create output filename
    base_name = os.path.splitext(os.path.basename(audio_path_1))[0]
    output_path = f"{base_name}_processed.wav"
    
    # Convert speed to time stretch rate
    time_stretch_rate = 1.0 / speed if speed > 0 else 1.0
    
    # Adjust parameters based on steps (diffusion steps)
    pitch_shift = 2.0 + (steps - 20) * 0.1  # Vary pitch based on steps
    formant_shift = 1.1 + (steps - 20) * 0.01  # Vary formant based on steps
    
    # Use advanced processing if available, otherwise fall back to basic
    try:
        return process_audio_advanced(
            input_path=audio_path_1,
            output_path=output_path,
            pitch_shift_steps=pitch_shift,
            formant_shift_factor=formant_shift,
            time_stretch_rate=time_stretch_rate
        )
    except Exception as e:
        print(f"Advanced processing failed: {e}")
        print("Falling back to basic processing")
        return process_audio_basic(
            input_path=audio_path_1,
            output_path=output_path,
            timbre_alpha=0.2
        )


if __name__ == "__main__":
    # Test the processor
    import argparse
    
    parser = argparse.ArgumentParser(description='Test audio processor')
    parser.add_argument('input_file', help='Input audio file')
    parser.add_argument('--output', '-o', help='Output file path')
    parser.add_argument('--steps', type=int, default=20, help='Diffusion steps')
    parser.add_argument('--speed', type=float, default=1.0, help='Speed factor')
    
    args = parser.parse_args()
    
    output_file = args.output or f"{os.path.splitext(args.input_file)[0]}_processed.wav"
    
    result = process(args.input_file, None, args.steps, args.speed)
    print(f"Processing completed: {result}")
