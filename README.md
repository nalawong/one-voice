# Voice Generation and Masking
![Ctrl+Alt+Belief](ctrl_alt_belief_gemini_generated.png "Ctrl+Alt+Belief - Gemini")

Masking of audio in several languages (Dialects, Minority languages) into unidentifiable voice characters to preserve the safety of the speaker.

*This project is completed under the Indigitous \#HACK25*

## Approach
We will have 2 tracks of approach due to the nature of the tasks:

1. [**Transformation**](transformation/README.md) - Perform augmentations on the audio files to mask and anonymise the voices
    - This is important in situations where access to compute in not available
    
2. [**Generation**](generation/README.md) - Leverage the power of existing pre-trained models to generate speech patterns while preserving intonations in the spoken language. Credit to XXX.
    - Requires compute, but creates a stronger mask making it harder to reverse engineer


