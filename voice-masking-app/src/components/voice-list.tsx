'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Search, Loader2 } from 'lucide-react';
import { VoiceCard } from './voice-card';
import { CustomVoiceCard } from './custom-voice-card';
import { Voice, parseCSV, filterVoices } from '@/lib/voice-utils';

interface VoiceListProps {
  onVoiceSelect: (voice: Voice) => void;
  selectedVoice?: Voice | null;
  onCustomVoiceSelect?: () => void;
  isCustomVoiceSelected?: boolean;
  hasReferenceAudio?: boolean;
}

export function VoiceList({ 
  onVoiceSelect, 
  selectedVoice,
  onCustomVoiceSelect,
  isCustomVoiceSelected = false,
  hasReferenceAudio = false
}: VoiceListProps) {
  const [voices, setVoices] = useState<Voice[]>([]);
  const [filteredVoices, setFilteredVoices] = useState<Voice[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentlyPlaying, setCurrentlyPlaying] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load voices data on component mount
  useEffect(() => {
    const loadVoices = async () => {
      try {
        // Load the CSV data from the audio-samples folder
        const response = await fetch('/audio-samples/data/tts-samples.csv');
        if (response.ok) {
          const csvText = await response.text();
          const voicesData = parseCSV(csvText);
          setVoices(voicesData);
          setFilteredVoices(voicesData);
        } else {
          console.error('Failed to load voices data');
        }
      } catch (error) {
        console.error('Error loading voices:', error);
      } finally {
        setLoading(false);
      }
    };

    loadVoices();
  }, []);

  // Filter voices when search query changes
  useEffect(() => {
    const filtered = filterVoices(voices, searchQuery);
    setFilteredVoices(filtered);
  }, [voices, searchQuery]);

  // Handle audio playback
  const handlePlay = (voice: Voice) => {
    const audioUrl = `/audio-samples/${voice.sample}`;
    console.log('Playing voice sample:', voice.name, 'URL:', audioUrl);
    
    // If clicking the same voice that's currently playing, toggle pause/play
    if (currentlyPlaying === voice.sample) {
      if (audioRef.current) {
        if (audioRef.current.paused) {
          audioRef.current.play();
        } else {
          audioRef.current.pause();
        }
      }
      return;
    }

    // Stop current audio if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    // Create new audio element
    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    setCurrentlyPlaying(voice.sample);

    // Handle audio events
    audio.onended = () => {
      console.log('Audio playback ended:', voice.name);
      setCurrentlyPlaying(null);
      audioRef.current = null;
    };

    audio.onerror = (error) => {
      console.error('Error playing audio:', error, 'URL:', audioUrl, 'Voice:', voice.name);
      setCurrentlyPlaying(null);
      audioRef.current = null;
    };

    // Play the audio
    audio.play().catch(error => {
      console.error('Error playing audio:', error, 'URL:', audioUrl, 'Voice:', voice.name);
      setCurrentlyPlaying(null);
      audioRef.current = null;
    });
  };

  // Cleanup audio on component unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading voices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Search Bar */}
      <div className="mb-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search voices by name, language, country..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <p className="text-sm text-gray-600 mt-2">
          {filteredVoices.length} of {voices.length} voices
          {searchQuery && ` matching "${searchQuery}"`}
        </p>
      </div>

      {/* Voice List */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        {/* Custom Voice Card - Always at the top */}
        {onCustomVoiceSelect && (
          <CustomVoiceCard
            isSelected={isCustomVoiceSelected}
            hasReferenceAudio={hasReferenceAudio}
            onSelect={onCustomVoiceSelect}
          />
        )}

        {/* Regular Voice Cards */}
        {filteredVoices.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">
              {searchQuery ? 'No voices found matching your search.' : 'No voices available.'}
            </p>
          </div>
        ) : (
          filteredVoices.map((voice, index) => (
            <VoiceCard
              key={`${voice.name}-${index}`}
              voice={voice}
              isPlaying={currentlyPlaying === voice.sample}
              isSelected={selectedVoice?.name === voice.name}
              onPlay={handlePlay}
              onSelect={onVoiceSelect}
            />
          ))
        )}
      </div>
    </div>
  );
}
