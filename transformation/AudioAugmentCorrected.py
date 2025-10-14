import numpy as np
import pyworld as pw
import librosa
import matplotlib.pyplot as plt
import soundfile as sf
import streamlit as st
import tempfile
import io
from IPython.display import Audio, display
from scipy.io import wavfile
from scipy.signal import lfilter
from scipy.signal.windows import hamming
from scipy.signal import find_peaks
from scipy.linalg import toeplitz

# Functions

def change_formant(sp, timbre_factor):
    """
    Warps the spectral envelope to shift formant frequencies.
    timbre_factor < 1 -> shifts formants up (brighter/feminine)
    timbre_factor > 1 -> shifts formants down (darker/masculine)
    """
    n_frames, n_bins = sp.shape
    new_sp = np.zeros_like(sp)

    freq_axis = np.linspace(0, 1, n_bins)
    warped_axis = np.clip(freq_axis ** timbre_factor, 0, 1)

    for t in range(n_frames):
        new_sp[t, :] = np.interp(freq_axis, warped_axis, sp[t, :])
    return new_sp


def lpc(y, order):
    """Compute Linear Predictive Coding (LPC) coefficients."""
    y = np.array(y)
    if len(y) <= order:
        raise ValueError("Input signal too short for LPC order.")
    
    # Autocorrelation
    r = np.correlate(y, y, mode='full')
    r = r[len(r)//2:]
    
    # Use scipy.linalg.toeplitz
    R = toeplitz(r[:order])
    rhs = -r[1:order+1]
    a = np.linalg.solve(R, rhs)
    a = np.concatenate(([1.0], a))
    
    # Prediction error
    e = r[0] + np.sum(a[1:] * r[1:order+1])
    return a, e

def get_formants_lpc(y,sr, order=12, sr_target=16000):
    y = y - np.mean(y)
    N = len(y)
    window = hamming(N)
    y = y * window

    # LPC analysis
    a, e = lpc(y, order)

    # Get roots of LPC polynomial
    roots = np.roots(a)
    roots = [r for r in roots if np.imag(r) >= 0.01]

    # Convert to Hz
    angz = np.arctan2(np.imag(roots), np.real(roots))
    formants = sorted(angz * (sr / (2 * np.pi)))

    # Keep first few (usually 3–4)
    return formants[:3]

def estimate_formants(y, sr, lpc_order=12):
    """Estimate formant frequencies (F1, F2, F3) using LPC analysis."""
    y = y / np.max(np.abs(y))
    window = np.hamming(len(y))
    y = y * window

    # Autocorrelation
    r = np.correlate(y, y, mode='full')
    r = r[len(r)//2:]

    # Build Toeplitz matrix for LPC
    R = np.empty((lpc_order, lpc_order))
    for i in range(lpc_order):
        R[i] = r[i:i+lpc_order]
    rhs = -r[1:lpc_order+1]

    try:
        a = np.linalg.solve(R, rhs)
    except np.linalg.LinAlgError:
        return []

    a = np.concatenate(([1], a))
    roots = np.roots(a)
    roots = [r for r in roots if np.imag(r) >= 0]

    angz = np.arctan2(np.imag(roots), np.real(roots))
    freqs = angz * (sr / (2 * np.pi))
    freqs = np.sort(freqs)
    formants = freqs[:3]  # F1, F2, F3
    return formants

# ---------------------------
# Streamlit GUI
# ---------------------------
st.set_page_config(page_title="Audio Augmentation GUI", page_icon="🎧", layout="centered")

st.title("🎧 Audio Augmentation GUI")
st.write("Upload or provide the path to an audio file, adjust parameters, and play both versions.")

# --- Upload section ---
uploaded_file = st.file_uploader("Upload an audio file (.wav):", type=["wav"])

if uploaded_file:
    # Save uploaded file temporarily
    temp_input = tempfile.NamedTemporaryFile(delete=False, suffix=".wav")
    temp_input.write(uploaded_file.read())
    temp_input.close()

    # Load and analyze audio
    x, fs = sf.read(temp_input.name)
    x = x.astype(np.float64)
    if x.ndim > 1:
        x = np.mean(x, axis=1)  # convert to mono if stereo

    # --- Display original audio ---
    st.audio(uploaded_file, format="audio/wav")
    st.caption("🔊 Original Audio")

    # --- Acoustic analysis ---
    st.subheader("🎵 Acoustic Analysis")

    # Compute F0 using pyworld
    f0, voiced_flag, voiced_probs = librosa.pyin(x,sr=fs,fmin=librosa.note_to_hz('C2'),fmax=librosa.note_to_hz('C7'))
    avg_f0 = np.nanmean(f0)
                                                                                    
    # Compute formants using LPC
    formants = get_formants_lpc(x,fs)

    # Display results
    if avg_f0 > 0:
        st.metric(label="Fundamental Frequency (F₀)", value=f"{avg_f0:.1f} Hz")
    else:
        st.warning("Could not estimate F₀ (pitch). Try a clearer speech sample.")

    if len(formants) > 0:
        st.write(
            f"**Formant Frequencies (Hz):**  \n"
            f"F₁ ≈ {formants[0]:.1f},  F₂ ≈ {formants[1]:.1f},  F₃ ≈ {formants[2]:.1f}"
        )
    else:
        st.warning("Could not estimate formants (speech too noisy or too short).")

    st.markdown("---")

    # --- Gender selection ---
    st.subheader("🗣️ Voice Conversion Settings")
    gender_choice = st.radio("Select Target Voice Type:", ["Female Voice", "Male Voice"])

    # Show sliders depending on selection
    if gender_choice == "Female Voice":
        st.write("**Adjust female voice transformation parameters:**")
        formant_low = np.array([290/formants[0],980/formants[1],2500/formants[2]])
        formant_high = np.array([900/formants[0],2790/formants[1],3500/formants[2]])
        pitch_factor = st.slider("Pitch Factor", 165/avg_f0, 255/avg_f0, 1.2, 0.05)
        timbre_factor = st.slider("Timbre Factor", np.max(formant_low), np.min(formant_high), value=None,step= 0.05)
    else:
        st.write("**Adjust male voice transformation parameters:**")
        formant_low = np.array([270/formants[0],840/formants[1],1690/formants[2]])
        formant_high = np.array([730/formants[0],2290/formants[1],3010/formants[2]])
        pitch_factor = st.slider("Pitch Factor", 85/avg_f0, 185/avg_f0, 1.2, 0.05)
        timbre_factor = st.slider("Timbre Factor", np.max(formant_low), np.min(formant_high), value=None, step=0.05)

    # --- Process button ---
    if st.button("Process Audio"):
        with st.spinner("Processing audio..."):
            f0, sp, ap = pw.wav2world(x, fs)

            # Apply transformations
            new_f0 = f0 * pitch_factor

            # Formant/timbre scaling (frequency warping)
            new_sp = change_formant(sp, timbre_factor)

            # Synthesize
            y = pw.synthesize(new_f0, new_sp, ap, fs)
            y = y / np.max(np.abs(y)) * 0.9

            # Save to buffer
            buffer = io.BytesIO()
            sf.write(buffer, y, fs, format="WAV")
            buffer.seek(0)

            st.success("✅ Audio processed successfully!")

            st.audio(buffer, format="audio/wav")
            st.caption("🎵 Processed Audio")

            st.download_button(
                label="💾 Download Processed Audio",
                data=buffer,
                file_name="processed_audio.wav",
                mime="audio/wav"
            )
else:
    st.info("Please upload a WAV file to begin.")