'use client';

import { useTranslation } from 'react-i18next';
import { Mail, Phone, MapPin } from 'lucide-react';

export function ContactInfo() {
    const { t } = useTranslation();

    return (
        <div className="space-y-6">
            <div className="flex items-start space-x-4">
                <MapPin className="mt-1 h-6 w-6 text-green-600" />
                <div>
                    <h3 className="font-semibold text-gray-900">{t('contact.info.address')}</h3>
                    <p className="text-gray-600">
                        sus,pashan,
                        <br />
                        Pune, Maharashtra, 411045
                        <br />
                        India
                    </p>
                </div>
            </div>
            <div className="flex items-start space-x-4">
                <Phone className="mt-1 h-6 w-6 text-green-600" />
                <div>
                    <h3 className="font-semibold text-gray-900">{t('contact.info.phone')}</h3>
                    <p className="text-gray-600">+91 9284456077</p>
                </div>
            </div>
            <div className="flex items-start space-x-4">
                <Mail className="mt-1 h-6 w-6 text-green-600" />
                <div>
                    <h3 className="font-semibold text-gray-900">{t('contact.info.email')}</h3>
                    <p className="text-gray-600">support@satyamagro.com</p>
                </div>
            </div>
        </div>
    );
}
