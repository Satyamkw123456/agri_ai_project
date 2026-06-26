'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';

export function LanguageSwitcher() {
    const { i18n } = useTranslation();

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
    };

    return (
        <div className="flex gap-2">
            <button
                className={`neu-toggle px-4 py-1.5 text-sm font-medium rounded-full transition-all ${i18n.language === 'en' ? 'active shadow-inner bg-primary/10 text-primary' : 'hover:bg-black/5'}`}
                onClick={() => changeLanguage('en')}
            >
                EN
            </button>
            <button
                className={`neu-toggle px-4 py-1.5 text-sm font-medium rounded-full transition-all ${i18n.language === 'hi' ? 'active shadow-inner bg-primary/10 text-primary' : 'hover:bg-black/5'}`}
                onClick={() => changeLanguage('hi')}
            >
                हिन्दी
            </button>
            <button
                className={`neu-toggle px-4 py-1.5 text-sm font-medium rounded-full transition-all ${i18n.language === 'mr' ? 'active shadow-inner bg-primary/10 text-primary' : 'hover:bg-black/5'}`}
                onClick={() => changeLanguage('mr')}
            >
                मराठी
            </button>
        </div>
    );
}
