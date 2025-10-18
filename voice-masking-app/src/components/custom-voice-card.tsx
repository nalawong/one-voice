'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Check } from 'lucide-react';

interface CustomVoiceCardProps {
  isSelected: boolean;
  hasReferenceAudio: boolean;
  onSelect: () => void;
}

export function CustomVoiceCard({ 
  isSelected, 
  hasReferenceAudio,
  onSelect
}: CustomVoiceCardProps) {

  return (
    <Card 
      className={`w-full hover:shadow-md transition-all cursor-pointer ${
        isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:shadow-lg'
      }`}
      onClick={onSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Avatar className="h-12 w-12 flex-shrink-0 bg-purple-100">
            <AvatarFallback className="bg-purple-100 text-purple-700 text-sm font-medium">
              CU
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg leading-tight mb-1">
                  Custom Voice
                </h3>
                <div className="text-sm text-gray-600 mb-2">
                  <span className="font-medium">Use your own reference audio</span>
                </div>
                <div className="text-sm text-gray-500">
                  Record or upload reference audio in the Reference Audio section below
                </div>
                
                {/* Status Indicator */}
                {hasReferenceAudio && (
                  <div className="flex items-center gap-2 text-xs text-green-600 mt-2">
                    <Check className="h-3 w-3" />
                    <span>Reference audio ready</span>
                  </div>
                )}
              </div>
              
              <div className="flex gap-2">
                {isSelected && (
                  <div className="flex items-center text-blue-600">
                    <Check className="h-4 w-4" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}