export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private stream: MediaStream | null = null;

  async startRecording(): Promise<void> {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.mediaRecorder = new MediaRecorder(this.stream);
      this.audioChunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.start();
    } catch (error) {
      console.error('Error starting recording:', error);
      throw new Error('Failed to start recording. Please check microphone permissions.');
    }
  }

  async stopRecording(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) {
        reject(new Error('No recording in progress'));
        return;
      }

      this.mediaRecorder.onstop = () => {
        const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
        this.cleanup();
        resolve(audioBlob);
      };

      this.mediaRecorder.stop();
    });
  }

  private cleanup(): void {
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.audioChunks = [];
  }

  isRecording(): boolean {
    return this.mediaRecorder?.state === 'recording';
  }
}

export const createAudioUrl = (blob: Blob): string => {
  return URL.createObjectURL(blob);
};

export const downloadAudio = (blob: Blob, filename: string): void => {
  const url = createAudioUrl(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const formatDuration = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export const getAudioDuration = (blob: Blob): Promise<number> => {
  return new Promise((resolve, reject) => {
    const audio = new Audio();
    const url = URL.createObjectURL(blob);
    
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(audio.duration);
    };
    
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load audio'));
    };
    
    audio.src = url;
  });
};

// Audio History Management
export interface AudioHistoryItem {
  id: string;
  name: string;
  timestamp: number;
  size: number;
  type: 'recording' | 'upload';
  duration?: number;
  blob: Blob;
  referenceBlob?: Blob; // Add reference audio blob
  outputBlob?: Blob; // Add output audio blob
  settings?: {
    voice: string;
    steps: number;
    speed: number;
    advanced: boolean;
  };
}

const AUDIO_HISTORY_KEY = 'audio-history';
const MAX_HISTORY_ITEMS = 50; // Limit to prevent localStorage bloat

export const saveAudioToHistory = async (audioBlob: Blob, type: 'recording' | 'upload', name?: string, settings?: AudioHistoryItem['settings'], referenceBlob?: Blob, outputBlob?: Blob): Promise<AudioHistoryItem> => {
  
  console.log('Saving to history', audioBlob, type, name);
  
  // Calculate duration
  let duration: number | undefined;
  try {
    duration = await getAudioDuration(audioBlob);
  } catch (error) {
    console.warn('Failed to calculate audio duration:', error);
  }
  
  const historyItem: AudioHistoryItem = {
    id: crypto.randomUUID(),
    name: name || `${type === 'recording' ? 'Recording' : 'Upload'} - ${new Date().toLocaleString()}`,
    timestamp: Date.now(),
    size: audioBlob.size,
    type,
    duration,
    blob: audioBlob,
    referenceBlob,
    outputBlob,
    settings
  };


  // Get existing history
  const existingHistory = getAudioHistory();
  
  // Add new item to beginning of array
  const updatedHistory = [historyItem, ...existingHistory].slice(0, MAX_HISTORY_ITEMS);
  
  // Save to localStorage (we'll store metadata, not the blob itself)
  const historyMetadata = updatedHistory.map(item => ({
    id: item.id,
    name: item.name,
    timestamp: item.timestamp,
    size: item.size,
    type: item.type,
    duration: item.duration,
    settings: item.settings,
    hasReference: !!item.referenceBlob,
    hasOutput: !!item.outputBlob
  }));
  
  localStorage.setItem(AUDIO_HISTORY_KEY, JSON.stringify(historyMetadata));
  
  // Store the actual blob separately (we'll use a simple approach for now)
  // In a real app, you might want to use IndexedDB for better blob storage
  const blobKey = `audio-blob-${historyItem.id}`;
  const reader = new FileReader();
  reader.onload = () => {
    localStorage.setItem(blobKey, reader.result as string);
  };
  reader.readAsDataURL(audioBlob);
  
  // Store reference blob if provided
  if (referenceBlob) {
    const referenceBlobKey = `reference-blob-${historyItem.id}`;
    const referenceReader = new FileReader();
    referenceReader.onload = () => {
      localStorage.setItem(referenceBlobKey, referenceReader.result as string);
    };
    referenceReader.readAsDataURL(referenceBlob);
  }
  
  // Store output blob if provided
  if (outputBlob) {
    const outputBlobKey = `output-blob-${historyItem.id}`;
    const outputReader = new FileReader();
    outputReader.onload = () => {
      localStorage.setItem(outputBlobKey, outputReader.result as string);
    };
    outputReader.readAsDataURL(outputBlob);
  }
  
  console.log('Saved to history', historyItem);
  return historyItem;
};

export const getAudioHistory = (): AudioHistoryItem[] => {
  try {
    const historyData = localStorage.getItem(AUDIO_HISTORY_KEY);
    console.log('Getting history, data length:', historyData?.length);
    if (!historyData) return [];
    
    const metadata = JSON.parse(historyData);
    console.log('Parsed metadata items:', metadata.length);
    
    // Reconstruct the full history items with blobs
    return metadata.map((item: Omit<AudioHistoryItem, 'blob' | 'referenceBlob' | 'outputBlob'> & { hasReference?: boolean; hasOutput?: boolean }) => {
      console.log('Processing item:', item.id, 'hasOutput:', item.hasOutput);
      const blobKey = `audio-blob-${item.id}`;
      const blobData = localStorage.getItem(blobKey);
      
      if (blobData) {
        // Convert data URL back to blob
        const byteCharacters = atob(blobData.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'audio/wav' });
        
        // Get reference blob if it exists
        let referenceBlob: Blob | undefined;
        if (item.hasReference) {
          const referenceBlobKey = `reference-blob-${item.id}`;
          const referenceBlobData = localStorage.getItem(referenceBlobKey);
          if (referenceBlobData) {
            const refByteCharacters = atob(referenceBlobData.split(',')[1]);
            const refByteNumbers = new Array(refByteCharacters.length);
            for (let i = 0; i < refByteCharacters.length; i++) {
              refByteNumbers[i] = refByteCharacters.charCodeAt(i);
            }
            const refByteArray = new Uint8Array(refByteNumbers);
            referenceBlob = new Blob([refByteArray], { type: 'audio/wav' });
          }
        }
        
        // Get output blob if it exists
        let outputBlob: Blob | undefined;
        if (item.hasOutput) {
          console.log('Loading output blob for item:', item.id);
          const outputBlobKey = `output-blob-${item.id}`;
          const outputBlobData = localStorage.getItem(outputBlobKey);
          if (outputBlobData) {
            const outByteCharacters = atob(outputBlobData.split(',')[1]);
            const outByteNumbers = new Array(outByteCharacters.length);
            for (let i = 0; i < outByteCharacters.length; i++) {
              outByteNumbers[i] = outByteCharacters.charCodeAt(i);
            }
            const outByteArray = new Uint8Array(outByteNumbers);
            outputBlob = new Blob([outByteArray], { type: 'audio/wav' });
            console.log('Successfully loaded output blob, size:', outputBlob.size);
          } else {
            console.log('No output blob data found for item:', item.id);
          }
        } else {
          console.log('Item has no output flag:', item.id);
        }
        
        const result = {
          ...item,
          blob,
          referenceBlob,
          outputBlob
        };
        
        console.log('Returning history item:', {
          id: result.id,
          hasOutput: !!result.outputBlob,
          outputSize: result.outputBlob?.size || 0
        });
        
        return result;
      }
      
      return null;
    }).filter(Boolean);
  } catch (error) {
    console.error('Error loading audio history:', error);
    return [];
  }
};

export const removeAudioFromHistory = (id: string): void => {
  try {
    // Remove from metadata
    const existingHistory = getAudioHistory();
    const updatedHistory = existingHistory.filter(item => item.id !== id);
    
    const historyMetadata = updatedHistory.map(item => ({
      id: item.id,
      name: item.name,
      timestamp: item.timestamp,
      size: item.size,
      type: item.type,
      duration: item.duration,
      settings: item.settings,
      hasReference: !!item.referenceBlob,
      hasOutput: !!item.outputBlob
    }));
    
    localStorage.setItem(AUDIO_HISTORY_KEY, JSON.stringify(historyMetadata));
    
    // Remove blob data
    localStorage.removeItem(`audio-blob-${id}`);
    localStorage.removeItem(`reference-blob-${id}`);
    localStorage.removeItem(`output-blob-${id}`);
  } catch (error) {
    console.error('Error removing audio from history:', error);
  }
};

export const updateAudioHistoryWithOutput = async (historyId: string, outputBlob: Blob): Promise<void> => {
  try {
    console.log('Updating history item with output audio', historyId, 'blob size:', outputBlob.size);
    
    // Get existing metadata from localStorage
    const historyData = localStorage.getItem(AUDIO_HISTORY_KEY);
    if (!historyData) {
      console.error('No history found');
      return;
    }
    
    const metadata = JSON.parse(historyData);
    console.log('Found metadata items:', metadata.length);
    const itemIndex = metadata.findIndex((item: { id: string }) => item.id === historyId);
    
    if (itemIndex === -1) {
      console.error('History item not found:', historyId);
      console.log('Available IDs:', metadata.map((item: { id: string }) => item.id));
      return;
    }
    
    console.log('Found item at index:', itemIndex);
    
    // Update the metadata to mark that this item has output
    const updatedMetadata = [...metadata];
    updatedMetadata[itemIndex] = {
      ...updatedMetadata[itemIndex],
      hasOutput: true
    };
    
    console.log('Updated metadata for item:', updatedMetadata[itemIndex]);
    
    // Save updated metadata
    localStorage.setItem(AUDIO_HISTORY_KEY, JSON.stringify(updatedMetadata));
    console.log('Saved updated metadata to localStorage');
    
    // Store the output blob and wait for it to complete
    const outputBlobKey = `output-blob-${historyId}`;
    await new Promise<void>((resolve, reject) => {
      const outputReader = new FileReader();
      outputReader.onload = () => {
        localStorage.setItem(outputBlobKey, outputReader.result as string);
        console.log('Successfully stored output blob in localStorage with key:', outputBlobKey);
        resolve();
      };
      outputReader.onerror = (error) => {
        console.error('Error reading output blob:', error);
        reject(error);
      };
      outputReader.readAsDataURL(outputBlob);
    });
    
    console.log('Output blob save completed');
    
  } catch (error) {
    console.error('Error updating audio history with output:', error);
    throw error;
  }
};

export const updateMostRecentHistoryWithOutput = async (outputBlob: Blob): Promise<void> => {
  try {
    console.log('Updating most recent history item with output audio, blob size:', outputBlob.size);
    
    // Get existing metadata from localStorage
    const historyData = localStorage.getItem(AUDIO_HISTORY_KEY);
    if (!historyData) {
      console.error('No history found');
      return;
    }
    
    const metadata = JSON.parse(historyData);
    if (metadata.length === 0) {
      console.error('No history items found');
      return;
    }
    
    // Get the most recent item (first in the array)
    const mostRecentItem = metadata[0];
    console.log('Most recent history item:', mostRecentItem.id);
    
    // Update the metadata to mark that this item has output
    const updatedMetadata = [...metadata];
    updatedMetadata[0] = {
      ...updatedMetadata[0],
      hasOutput: true
    };
    
    console.log('Updated metadata for most recent item:', updatedMetadata[0]);
    
    // Save updated metadata
    localStorage.setItem(AUDIO_HISTORY_KEY, JSON.stringify(updatedMetadata));
    console.log('Saved updated metadata to localStorage');
    
    // Store the output blob and wait for it to complete
    const outputBlobKey = `output-blob-${mostRecentItem.id}`;
    await new Promise<void>((resolve, reject) => {
      const outputReader = new FileReader();
      outputReader.onload = () => {
        localStorage.setItem(outputBlobKey, outputReader.result as string);
        console.log('Successfully stored output blob in localStorage with key:', outputBlobKey);
        resolve();
      };
      outputReader.onerror = (error) => {
        console.error('Error reading output blob:', error);
        reject(error);
      };
      outputReader.readAsDataURL(outputBlob);
    });
    
    console.log('Output blob save completed for most recent item');
    
  } catch (error) {
    console.error('Error updating most recent audio history with output:', error);
    throw error;
  }
};

export const clearAudioHistory = (): void => {
  try {
    // Get all history items to remove their blob data
    const history = getAudioHistory();
    
    // Remove all blob entries
    history.forEach(item => {
      localStorage.removeItem(`audio-blob-${item.id}`);
      localStorage.removeItem(`reference-blob-${item.id}`);
      localStorage.removeItem(`output-blob-${item.id}`);
    });
    
    // Remove metadata
    localStorage.removeItem(AUDIO_HISTORY_KEY);
  } catch (error) {
    console.error('Error clearing audio history:', error);
  }
};
