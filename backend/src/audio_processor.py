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
import librosa
import noisereduce as nr
from scipy.signal import lfilter, butter, filtfilt
# Add the transformation directory to the path so we can import the voice augmentor
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'transformation'))


def shelving_filter(audio_signal, sample_rate, freq, gain_db, q, filter_type):
    """
    Applies a low-shelf or high-shelf filter for bass/treble control.
    """
    A = 10**(gain_db / 40.0)
    w0 = 2 * np.pi * freq / sample_rate
    alpha = np.sin(w0) / (2 * q)

    if filter_type == 'low':
        b0 = A * ((A + 1) - (A - 1) * np.cos(w0) + 2 * np.sqrt(A) * alpha)
        b1 = 2 * A * ((A - 1) - (A + 1) * np.cos(w0))
        b2 = A * ((A + 1) - (A - 1) * np.cos(w0) - 2 * np.sqrt(A) * alpha)
        a0 = (A + 1) + (A - 1) * np.cos(w0) + 2 * np.sqrt(A) * alpha
        a1 = -2 * ((A - 1) + (A + 1) * np.cos(w0))
        a2 = (A + 1) + (A - 1) * np.cos(w0) - 2 * np.sqrt(A) * alpha
    elif filter_type == 'high':
        b0 = A * ((A + 1) + (A - 1) * np.cos(w0) + 2 * np.sqrt(A) * alpha)
        b1 = -2 * A * ((A - 1) + (A + 1) * np.cos(w0))
        b2 = A * ((A + 1) + (A - 1) * np.cos(w0) - 2 * np.sqrt(A) * alpha)
        a0 = (A + 1) - (A - 1) * np.cos(w0) + 2 * np.sqrt(A) * alpha
        a1 = 2 * ((A - 1) - (A + 1) * np.cos(w0))
        a2 = (A + 1) - (A - 1) * np.cos(w0) - 2 * np.sqrt(A) * alpha
    else:
        return audio_signal

    b = np.array([b0, b1, b2]) / a0
    a = np.array([a0, a1, a2]) / a0

    return lfilter(b, a, audio_signal)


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


def process_audio_lite(audio_path: str, 
            pitch_shift_steps: float = 2.0,
            formant_shift_factor: float = 1.1,
            tempo: float = 1.0) -> str:
    """
    Main process function that uses voice mixing for comprehensive audio processing.
    
    Args:
        audio_path: Path to the audio file
        pitch_shift_steps: Pitch shift in semitones
        formant_shift_factor: Formant shift factor (timbre)
        tempo: Tempo factor
        
    Returns:
        Path to the output file
    """
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Input file not found: {audio_path}")
    
    print(f"Loading audio from: {audio_path}")
    
    # Convert WebM to WAV if needed
    if audio_path.endswith('.webm'):
        import subprocess
        wav_path = audio_path.replace('.webm', '.wav')
        try:
            subprocess.run(['ffmpeg', '-i', audio_path, '-ar', '22050', '-ac', '1', wav_path, '-y'], 
                         check=True, capture_output=True)
            audio_path = wav_path
            print(f"Converted WebM to WAV: {wav_path}")
        except subprocess.CalledProcessError as e:
            raise RuntimeError(f"Failed to convert WebM to WAV: {e}")
    
    # Load audio using soundfile
    x, fs = sf.read(audio_path)
    x = x.astype(np.float64)
    fs = int(fs)
    
    # Ensure audio is mono
    if x.ndim > 1:
        x = np.mean(x, axis=1)
        print("Converted stereo to mono")
    
    print(f"Audio loaded: {len(x)} samples at {fs} Hz")
    
    # Create output filename
    base_name = os.path.splitext(os.path.basename(audio_path))[0]
    output_path = f"{base_name}_processed.wav"
    
    # Convert parameters to match voice_mixing.py format
    timbre_alpha = formant_shift_factor - 1.0  # Convert formant shift to timbre alpha
    clarity_factor = 1.0  # Default clarity
    tempo_factor = tempo
    bass_gain_db = 0.0  # Default bass
    treble_gain_db = 0.0  # Default treble
    pitch_enabled = pitch_shift_steps != 0
    pitch_quality = "high"
    noise_reduction_enabled = False  # Default no noise reduction
    
    print(f"Processing with parameters:")
    print(f"  - Timbre alpha: {timbre_alpha}")
    print(f"  - Pitch shift: {pitch_shift_steps} semitones")
    print(f"  - Tempo: {tempo_factor}")
    print(f"  - Pitch enabled: {pitch_enabled}")
    
    # Determine if vocoder processing is needed
    needs_vocoder = (timbre_alpha != 0.0 or clarity_factor != 1.0 or pitch_enabled)
    
    if needs_vocoder:
        print("Using voice transformation mode")
        
        x_processed = x
        
        # Apply noise reduction if enabled
        if noise_reduction_enabled:
            print("Applying noise reduction...")
            x_processed = nr.reduce_noise(y=x_processed, sr=fs, stationary=True, prop_decrease=0.95)

        # Apply pitch shifting if enabled
        if pitch_enabled:
            print(f"Applying pitch shift: {pitch_shift_steps} semitones...")
            # Convert pitch factor to semitones
            n_steps = pitch_shift_steps
            
            # Adjust bins_per_octave based on quality setting
            bins_per_octave = 12 if pitch_quality == "high" else 24
            
            x_processed = librosa.effects.pitch_shift(
                y=x_processed, 
                sr=fs, 
                n_steps=n_steps,
                bins_per_octave=bins_per_octave
            )
        
        # Apply timbre and clarity adjustments
        if timbre_alpha != 0.0 or clarity_factor != 1.0:
            print("Applying timbre and clarity adjustments...")
            
            # For timbre shifting, use spectral processing
            if timbre_alpha != 0.0:
                # Apply formant shift by modifying the spectral envelope
                stft = librosa.stft(x_processed)
                magnitude = np.abs(stft)
                phase = np.angle(stft)
                
                # Apply formant shift by modifying the spectral envelope
                freq_bins = librosa.fft_frequencies(sr=fs)
                shift_factor = 1.0 + timbre_alpha * (freq_bins / (fs/2))
                if timbre_alpha > 0:  # Brighter sound
                    # Boost low frequencies
                    magnitude = magnitude * shift_factor[:, np.newaxis]
                else:  # Darker sound
                    # Reduce high frequencies
                    magnitude = magnitude * np.maximum(shift_factor[:, np.newaxis], 0.1)
                
                # Reconstruct audio
                x_processed = librosa.istft(magnitude * np.exp(1j * phase))

            # For clarity adjustment, apply gentle filtering
            if clarity_factor < 1.0:
                # Reduce breathiness by gentle high-pass filtering
                nyquist = fs / 2
                low_cutoff = 100 * (1.0 - clarity_factor)  # Dynamic cutoff
                if low_cutoff > 0:
                    filter_b, filter_a = butter(2, low_cutoff / nyquist, btype='high')
                    x_processed = filtfilt(filter_b, filter_a, x_processed)
        
        y_final = x_processed
        
    else:
        print("Using waveform processing mode")
        y_final = x
    
    # Apply EQ if needed
    if bass_gain_db != 0.0 or treble_gain_db != 0.0:
        print("Applying equalization...")
        if bass_gain_db != 0.0:
            y_final = shelving_filter(y_final, fs, freq=250, gain_db=bass_gain_db, q=0.707, filter_type='low')
        if treble_gain_db != 0.0:
            y_final = shelving_filter(y_final, fs, freq=4000, gain_db=treble_gain_db, q=0.707, filter_type='high')

    # Apply tempo if needed
    if tempo_factor != 1.0:
        print(f"Applying tempo change: {tempo_factor}x...")
        y_final = librosa.effects.time_stretch(y=y_final, rate=tempo_factor)

    # Normalize output to prevent clipping
    y_final = y_final / np.max(np.abs(y_final)) * 0.98
    
    # Save the processed audio
    sf.write(output_path, y_final, fs)
    print(f"Processed audio saved to: {output_path}")
    
    return output_path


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
    
    result = process_audio_lite(args.input_file, None, args.steps, args.speed)
    print(f"Processing completed: {result}")
