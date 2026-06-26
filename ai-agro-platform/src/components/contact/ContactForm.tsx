'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';

import { useState } from 'react';

export function ContactForm() {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        message: ''
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setFormData({
            ...formData,
            [e.target.id]: e.target.value
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        console.log('Contact Form Submitted:', formData);
        alert(`Thank you ${formData.name}! We will contact you soon.`);
        setFormData({ name: '', phone: '', message: '' });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium text-gray-700">
                    {t('contact.form.name')}
                </label>
                <input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    placeholder="John Doe"
                    required
                />
            </div>
            <div className="space-y-2">
                <label htmlFor="phone" className="text-sm font-medium text-gray-700">
                    {t('contact.form.phone')}
                </label>
                <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    placeholder="+91 98765 43210"
                    required
                />
            </div>
            <div className="space-y-2">
                <label htmlFor="message" className="text-sm font-medium text-gray-700">
                    {t('contact.form.message')}
                </label>
                <textarea
                    id="message"
                    rows={4}
                    value={formData.message}
                    onChange={handleChange}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm placeholder-gray-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                    placeholder="How can we help you?"
                    required
                />
            </div>
            <Button type="submit" className="w-full">
                {t('contact.form.submit')}
            </Button>
        </form>
    );
}
