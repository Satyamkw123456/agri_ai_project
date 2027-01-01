'use client';

import { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface ImageUploaderProps {
    onAnalyze: (file: File) => void;
    isAnalyzing: boolean;
}

export function ImageUploader({ onAnalyze, isAnalyzing }: ImageUploaderProps) {
    const { t } = useTranslation();
    const [preview, setPreview] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const objectUrl = URL.createObjectURL(file);
            setPreview(objectUrl);
        }
    };

    const clearImage = () => {
        setPreview(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleAnalyze = () => {
        if (fileInputRef.current?.files?.[0]) {
            onAnalyze(fileInputRef.current.files[0]);
        }
    };

    return (
        <div className="w-full">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
            />

            {!preview ? (
                <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 py-12 text-center transition-colors hover:border-green-500 hover:bg-green-50 cursor-pointer"
                >
                    <div className="mb-4 rounded-full bg-green-100 p-4">
                        <Upload className="h-8 w-8 text-green-600" />
                    </div>
                    <p className="text-lg font-medium text-gray-700">
                        {t('ai.disease.upload')}
                    </p>
                    <p className="mt-2 text-sm text-gray-500">
                        JPG, PNG (Max 5MB)
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-black h-64 sm:h-80 w-full flex items-center justify-center">
                        <button
                            onClick={clearImage}
                            className="absolute right-2 top-2 z-10 rounded-full bg-white/80 p-1 text-gray-700 hover:bg-white"
                            disabled={isAnalyzing}
                        >
                            <X className="h-5 w-5" />
                        </button>
                        <div className="relative h-full w-full">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={preview}
                                alt="Preview"
                                className="h-full w-full object-contain"
                            />
                        </div>
                    </div>

                    <Button
                        onClick={handleAnalyze}
                        className="w-full"
                        size="lg"
                        disabled={isAnalyzing}
                    >
                        {isAnalyzing ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {t('ai.disease.analyzing')}
                            </>
                        ) : (
                            t('ai.disease.title')
                        )}
                    </Button>
                </div>
            )}
        </div>
    );
}
