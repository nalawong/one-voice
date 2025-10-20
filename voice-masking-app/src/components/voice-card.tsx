'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Play, Pause, Check } from 'lucide-react';
import { Voice } from '@/lib/voice-utils';

interface VoiceCardProps {
  voice: Voice;
  isPlaying: boolean;
  isSelected: boolean;
  onPlay: (voice: Voice) => void;
  onSelect: (voice: Voice) => void;
}

export function VoiceCard({ voice, isPlaying, isSelected, onPlay, onSelect }: VoiceCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarUrl = (name: string) => {
    const seed = name.replace(/\s+/g, '').toLowerCase();
    return `https://source.unsplash.com/150x150/?portrait,headshot&seed=${seed}`;
  };

  return (
    <Card 
      className={`w-full hover:shadow-md transition-all cursor-pointer ${
        isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:shadow-lg'
      }`}
      onClick={() => onSelect(voice)}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Avatar className={`h-12 w-12 flex-shrink-0 ${
            voice.gender.toLowerCase() === 'male' 
              ? 'bg-blue-100' 
              : 'bg-pink-100'
          }`}>
            <AvatarImage 
              src={getAvatarUrl(voice.name)} 
              alt={voice.name}
              className="object-cover"
            />
            <AvatarFallback className={`text-sm font-medium ${
              voice.gender.toLowerCase() === 'male' 
                ? 'bg-blue-100 text-blue-700' 
                : 'bg-pink-100 text-pink-700'
            }`}>
              {getInitials(voice.name)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg leading-tight mb-1">
                  {voice.name}
                </h3>
                <div className="text-sm text-gray-600 mb-2">
                  <span className="font-medium">{voice.gender}</span>
                  {voice.personalities && (
                    <span className="ml-2 text-xs bg-gray-100 px-2 py-1 rounded">
                      {voice.personalities}
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-700">
                  <div className="flex flex-wrap gap-2">
                    {voice.language}
                    <span className="text-gray-400">•</span>
                    {voice.country}
                    {voice.categories && (
                      <>
                        <span className="text-gray-400">•</span>
                        {voice.categories}
                      </>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex gap-2">
                {isSelected && (
                  <div className="flex items-center text-blue-600">
                    <Check className="h-4 w-4" />
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlay(voice);
                  }}
                  className="flex-shrink-0 h-10 w-10 p-0"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
