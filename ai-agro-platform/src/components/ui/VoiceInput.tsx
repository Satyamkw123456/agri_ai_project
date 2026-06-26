'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from './Button';
import { useTranslation } from 'react-i18next';
import { SpeechRecognitionEvent } from '@/types';

interface VoiceInputProps {
    onResult: (text: string) => void;
    placeholder?: string;
    className?: string;
    language?: 'en-IN' | 'hi-IN' | 'mr-IN';
}

export function VoiceInput({ onResult, className, language = 'en-IN' }: VoiceInputProps) {
    const [isListening, setIsListening] = useState(false);
    const [browserSupportsSpeech, setBrowserSupportsSpeech] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
            setBrowserSupportsSpeech(true);
        }
    }, []);

    const startListening = useCallback(() => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = language;
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
            const current = event.resultIndex;
            const transcript = event.results[current][0].transcript;
            
            // Allow time for the user to finish speaking
            onResult(transcript);
            setIsListening(false);
        };

        recognition.onerror = (event: Event & { error?: string }) => {
            console.error('Speech recognition error:', event.error);
            setIsListening(false);
            alert('Could not hear you. Please try again or type.');
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.start();
    }, [onResult]);

    if (!browserSupportsSpeech) return null;

    return (
        <div className={className}>
            <Button
                type="button"
                variant={isListening ? 'secondary' : 'outline'}
                size="md"
                onClick={startListening}
                disabled={isListening}
                className={`relative flex items-center gap-2 ${isListening ? 'animate-pulse' : ''}`}
            >
                {isListening ? (
                    <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span className="text-sm font-bold">Listening...</span>
                    </>
                ) : (
                    <>
                        <Mic className="h-5 w-5" />
                        <span className="text-sm font-bold">Voice Support</span>
                    </>
                )}
            </Button>
        </div>
    );
}
