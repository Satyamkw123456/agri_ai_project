'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import { VoiceInput } from '@/components/ui/VoiceInput';
import { User, Phone, MapPin } from 'lucide-react';

export function RegisterForm() {
    const { t } = useTranslation();
    const router = useRouter();
    const { uiMode } = useTheme();

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        location: ''
    });

    const isFarmer = uiMode === 'farmer';

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleVoiceResult = (field: string, text: string) => {
        setFormData(prev => ({ ...prev, [field]: text }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Registering:', formData);
        alert(`Registration successful for ${formData.name}! Please Login.`);
        router.push('/login');
    };

    return (
        <div className={`w-full max-w-[450px] min-w-[300px] rounded-2xl border border-gray-100 bg-white p-5 sm:p-8 shadow-xl shrink-0 overflow-hidden ${isFarmer ? 'scale-105' : ''}`}>
            <h2 className={`mb-6 text-center font-bold text-gray-900 ${isFarmer ? 'text-4xl' : 'text-2xl'}`}>
                {isFarmer ? 'REGISTER' : t('auth.register.title')}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                    <label className={`flex items-center gap-2 font-medium text-gray-700 ${isFarmer ? 'text-xl' : 'text-sm'}`}>
                        <User className={isFarmer ? 'h-6 w-6' : 'h-4 w-4'} />
                        {isFarmer ? 'YOUR NAME' : t('auth.register.name')}
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className={`w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-green-500 focus:ring-green-500 ${isFarmer ? 'text-2xl' : 'text-sm'}`}
                            required
                        />
                        {isFarmer && <VoiceInput onResult={(text) => handleVoiceResult('name', text)} />}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className={`flex items-center gap-2 font-medium text-gray-700 ${isFarmer ? 'text-xl' : 'text-sm'}`}>
                        <Phone className={isFarmer ? 'h-6 w-6' : 'h-4 w-4'} />
                        {isFarmer ? 'PHONE NUMBER' : t('auth.login.phone')}
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            className={`w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-green-500 focus:ring-green-500 ${isFarmer ? 'text-2xl' : 'text-sm'}`}
                            required
                        />
                        {isFarmer && <VoiceInput onResult={(text) => handleVoiceResult('phone', text)} />}
                    </div>
                </div>

                <div className="space-y-2">
                    <label className={`flex items-center gap-2 font-medium text-gray-700 ${isFarmer ? 'text-xl' : 'text-sm'}`}>
                        <MapPin className={isFarmer ? 'h-6 w-6' : 'h-4 w-4'} />
                        {isFarmer ? 'YOUR VILLAGE' : t('auth.register.location')}
                    </label>
                    <div className="flex gap-2">
                        <input
                            type="text"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            className={`w-full rounded-xl border border-gray-300 px-4 py-3 focus:border-green-500 focus:ring-green-500 ${isFarmer ? 'text-2xl' : 'text-sm'}`}
                            required
                        />
                        {isFarmer && <VoiceInput onResult={(text) => handleVoiceResult('location', text)} />}
                    </div>
                </div>

                <Button type="submit" size={isFarmer ? 'xl' : 'lg'} className="w-full py-4 text-xl">
                    {isFarmer ? 'SAVE & JOIN' : t('auth.register.submit')}
                </Button>
            </form>
        </div>
    );
}
