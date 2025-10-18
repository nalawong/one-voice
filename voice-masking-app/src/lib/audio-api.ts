/**
 * API service for audio processing operations
 */

export interface AudioProcessingRequest {
  diffusionSteps: number;
  speed: number;
  sourceAudio?: Blob;
  referenceAudio?: Blob;
}

export interface AudioProcessingResponse {
  success: boolean;
  audioBlob?: Blob;
  error?: string;
}

export class AudioAPI {
  private static readonly BASE_URL = 'http://localhost:8000';

  /**
   * Process audio with advanced settings
   */
  static async processAudioAdvanced(request: AudioProcessingRequest): Promise<AudioProcessingResponse> {
    try {
      const formData = new FormData();
      formData.append('diffusion_steps', request.diffusionSteps.toString());
      formData.append('speed', request.speed.toString());
      
      if (request.sourceAudio) {
        formData.append('source_audio', request.sourceAudio, 'input.wav');
      }
      
      if (request.referenceAudio) {
        formData.append('reference_audio', request.referenceAudio, 'reference.wav');
      }

      // Log FormData contents for debugging
      console.log('FormData contents:');
      for (const [key, value] of formData.entries()) {
        console.log(`${key}:`, value);
      }

      const response = await fetch(`${this.BASE_URL}/process_audio_advanced`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      // Get the audio blob from the response
      const audioBlob = await response.blob();
      
      console.log('Audio processed successfully');
      
      return {
        success: true,
        audioBlob
      };
    } catch (error) {
      console.error('Error processing audio:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Process audio with lite settings (if needed in the future)
   */
  static async processAudioLite(
    pitchShiftSteps: number,
    formantShiftFactor: number,
    tempo: number,
    audioInput: Blob
  ): Promise<AudioProcessingResponse> {
    try {
      const formData = new FormData();
      formData.append('pitch_shift_steps', pitchShiftSteps.toString());
      formData.append('formant_shift_factor', formantShiftFactor.toString());
      formData.append('tempo', tempo.toString());
      formData.append('audio_input', audioInput, 'input.wav');

      const response = await fetch(`${this.BASE_URL}/process_audio_lite`, {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`);
      }

      const audioBlob = await response.blob();
      
      return {
        success: true,
        audioBlob
      };
    } catch (error) {
      console.error('Error processing audio (lite):', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Health check for the API
   */
  static async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.BASE_URL}/health`);
      return response.ok;
    } catch {
      return false;
    }
  }
}
