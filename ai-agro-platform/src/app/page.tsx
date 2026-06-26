export default function Page() {
  return (
    <main className="min-h-screen bg-background">
{/*  BEGIN: MainHeader  */}

{/*  END: MainHeader  */}
{/*  BEGIN: HeroSection  */}
<section className="relative pt-20 pb-32 flex items-center justify-center min-h-[80vh]">
{/*  Background Image with Overlay  */}
<div className="absolute inset-0 z-0">
<img alt="Modern Farming" className="w-full h-full object-cover" src="https://lh3.googleusercontent.com/aida-public/AB6AXuChiKKGrsbe9meDXlH3LE0gGvlLVkTnqfecim5CUfzfvfd8-ddJBLr8I2en-8X3GtibE6DW2TPXZ4EU8LvnZq4EVB-ExNAuBbqGpuZj4Xxg7tj0m0U_Dr45b1zJ5nwRcOXfzm6r5-6ZYJwu5eQyytZJxeR76smWiM9acxoNfdXGouVW6fSv4uvFu2uAWryI_E-xOyW0lKwpn6ilibix6ZxGH89AzkO2XBzwxaTcdsjHj_1fvmgZyAi4So_uDATv_103IKgbF8hei18"/>
<div className="absolute inset-0 bg-black/50 mix-blend-multiply"></div>
<div className="absolute inset-0 bg-linear-to-b from-brand-primary/40 to-transparent"></div>
</div>
{/*  Content  */}
<div className="relative z-10 text-center px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto mt-16">
<h3 className="text-sm font-bold tracking-widest text-white/80 uppercase mb-4">Satyam AgroTech • Growing Tomorrow</h3>
<h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-6">
        SATYAM <span className="text-brand-accent">AGROTECH</span>
</h1>
<p className="mt-4 text-xl md:text-2xl text-gray-200 font-medium mb-10">
        Empowering Farmers with Artificial Intelligence
      </p>
<div className="flex justify-center gap-4">
<a className="btn-primary px-8 py-3.5 rounded-full text-base font-semibold shadow-lg" href="#">Get Started</a>
</div>
</div>
</section>
{/*  END: HeroSection  */}
{/*  BEGIN: StatsBar  */}
<section className="bg-white border-y border-gray-200 relative z-20 -mt-16 mx-4 sm:mx-8 lg:mx-auto max-w-5xl rounded-2xl shadow-xl">
<div className="px-4 py-8 sm:px-6 lg:px-8">
<div className="grid grid-cols-2 gap-8 md:grid-cols-4 text-center">
<div>
<p className="text-4xl font-extrabold text-brand-primary">10</p>
<p className="mt-1 text-sm font-medium text-gray-500 uppercase tracking-wide">States</p>
<p className="text-xs text-gray-400 mt-1">Operating States</p>
</div>
<div>
<p className="text-4xl font-extrabold text-brand-primary">5M+</p>
<p className="mt-1 text-sm font-medium text-gray-500 uppercase tracking-wide">Farmers</p>
<p className="text-xs text-gray-400 mt-1">Farmers Served</p>
</div>
<div>
<p className="text-4xl font-extrabold text-brand-primary">92%</p>
<p className="mt-1 text-sm font-medium text-gray-500 uppercase tracking-wide">Accuracy</p>
<p className="text-xs text-gray-400 mt-1">Advisory Accuracy</p>
</div>
<div>
<p className="text-4xl font-extrabold text-brand-primary">3x</p>
<p className="mt-1 text-sm font-medium text-gray-500 uppercase tracking-wide">Yield</p>
<p className="text-xs text-gray-400 mt-1">Yield Improvement</p>
</div>
</div>
</div>
</section>
{/*  END: StatsBar  */}
{/*  BEGIN: SolutionsSection  */}
<section className="py-24 bg-brand-bg">
<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
<div className="text-center max-w-3xl mx-auto mb-16">
<h2 className="text-3xl font-bold text-gray-900 sm:text-4xl">Precision Agriculture Solutions</h2>
<p className="mt-4 text-lg text-gray-600">Unlock the power of artificial intelligence to optimize every stage of your farming cycle.</p>
</div>
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
{/*  Card 1  */}
<div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
<div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-brand-primary mb-6">
<i className="fa-solid fa-leaf text-xl"></i>
</div>
<h3 className="text-xl font-bold text-gray-900 mb-3">AI Crop Advisory</h3>
<p className="text-sm text-gray-600 mb-6">Instant disease recognition from smartphone camera.</p>
<a className="btn-outline px-4 py-2 rounded-full text-xs font-semibold" href="#">Learn More</a>
</div>
{/*  Card 2  */}
<div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
<div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-brand-primary mb-6">
<i className="fa-solid fa-flask text-xl"></i>
</div>
<h3 className="text-xl font-bold text-gray-900 mb-3">Soil Health Analysis</h3>
<p className="text-sm text-gray-600 mb-6">IoT and satellite data for soil nutrient maps.</p>
<a className="btn-outline px-4 py-2 rounded-full text-xs font-semibold" href="#">Learn More</a>
</div>
{/*  Card 3  */}
<div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
<div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-brand-primary mb-6">
<i className="fa-solid fa-cloud-sun-rain text-xl"></i>
</div>
<h3 className="text-xl font-bold text-gray-900 mb-3">Weather Intelligence</h3>
<p className="text-sm text-gray-600 mb-6">Micro-climate predictions specific to your exact plot.</p>
<a className="btn-outline px-4 py-2 rounded-full text-xs font-semibold" href="#">Learn More</a>
</div>
{/*  Card 4  */}
<div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow">
<div className="w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-brand-primary mb-6">
<i className="fa-solid fa-chart-line text-xl"></i>
</div>
<h3 className="text-xl font-bold text-gray-900 mb-3">Market Price Insights</h3>
<p className="text-sm text-gray-600 mb-6">Historically accurate price trends across major Mandis.</p>
<a className="btn-outline px-4 py-2 rounded-full text-xs font-semibold" href="#">Learn More</a>
</div>
</div>
</div>
</section>
{/*  END: SolutionsSection  */}
{/*  BEGIN: PhotoGallery  */}
<section className="py-12 bg-white border-y border-gray-200 overflow-hidden">
<div className="flex space-x-4 px-4 w-max animate-slide-right hover:[animation-play-state:paused]">
{/*  Half 1  */}
<img alt="Crop Diagnostic" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAXQ-5YBt9Rx9PV5k-G2jEylQ3LYZ8VXcj13RhJINcujnkSc2krmiy0fIOZJWHhD7K5hvJQux4K9NJ1HiDXXq0KqRpv4vGBShhmvYtRwdnMBLMYfK6PMs33MwwFFIIsyoU7peixKucgV3W6L3RAEoeaYNR72DeCVgZUFmqMFDmUmEXJ4-PrHIpCjHllZt8zg0_TM73hlehaboUKgiwhu-HSeoj6GeAJcsnWAhuQwpZQAH2AoKfsrmWFmm3jfTx2EoioN-H7LSeqlSQ"/>
<img alt="Precision Sensor" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCOPlhBevdfpCTyEzbT_WKTi1063rqAMW7bYbwsdj0wMjoYXmyPFeYxuCxEx4iO97P-XRWyO2roaHP4Eg7BzH1pTKSrq1JqDKCENzG9m-OXccJmRF-fFSMMiZqfpfBGhLX89ehyMt5T6R83-IEV-2TBkO-vSfj6waRvBDlLG-eJr98crouvWctuzvbl0WWgQC-Yh7RHtff698_wdwyE8RlcxBTgD7TG7X9kQJ1hk5kf0syfsUcCtO_hOyfcwF9cWJ5ndc2fidqMSr4"/>
<img alt="Aerial Drone Map" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDI0CtAuLholp4spccstOj6OxiIdWdY8vbQASEqvUHdPsIcUgHFz_7Pga9jHdUZ7ImFdnqYXNnTZtMBV8uC0m0MSSYnPaETx0wWxCw3plrbCVhNt-23ojZMj_nVrbifJd9Wi6QqbKs62FGEfUcy8a5xKodnsXACfO7TH-1rMe_BZNJWcmqWxj9WNnG2YShTBQNlMnhzxVlf7dFzRauhUyMAypcpPvVncZayu0eE9Ue9zbjtmUd82vkESbMgS6ODhM01qnOta-F_je4"/>
<img alt="Crop Diagnostic" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAXQ-5YBt9Rx9PV5k-G2jEylQ3LYZ8VXcj13RhJINcujnkSc2krmiy0fIOZJWHhD7K5hvJQux4K9NJ1HiDXXq0KqRpv4vGBShhmvYtRwdnMBLMYfK6PMs33MwwFFIIsyoU7peixKucgV3W6L3RAEoeaYNR72DeCVgZUFmqMFDmUmEXJ4-PrHIpCjHllZt8zg0_TM73hlehaboUKgiwhu-HSeoj6GeAJcsnWAhuQwpZQAH2AoKfsrmWFmm3jfTx2EoioN-H7LSeqlSQ"/>
<img alt="Precision Sensor" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCOPlhBevdfpCTyEzbT_WKTi1063rqAMW7bYbwsdj0wMjoYXmyPFeYxuCxEx4iO97P-XRWyO2roaHP4Eg7BzH1pTKSrq1JqDKCENzG9m-OXccJmRF-fFSMMiZqfpfBGhLX89ehyMt5T6R83-IEV-2TBkO-vSfj6waRvBDlLG-eJr98crouvWctuzvbl0WWgQC-Yh7RHtff698_wdwyE8RlcxBTgD7TG7X9kQJ1hk5kf0syfsUcCtO_hOyfcwF9cWJ5ndc2fidqMSr4"/>
<img alt="Aerial Drone Map" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDI0CtAuLholp4spccstOj6OxiIdWdY8vbQASEqvUHdPsIcUgHFz_7Pga9jHdUZ7ImFdnqYXNnTZtMBV8uC0m0MSSYnPaETx0wWxCw3plrbCVhNt-23ojZMj_nVrbifJd9Wi6QqbKs62FGEfUcy8a5xKodnsXACfO7TH-1rMe_BZNJWcmqWxj9WNnG2YShTBQNlMnhzxVlf7dFzRauhUyMAypcpPvVncZayu0eE9Ue9zbjtmUd82vkESbMgS6ODhM01qnOta-F_je4"/>
{/*  Half 2 (Duplicated for seamless scrolling)  */}
<img alt="Crop Diagnostic" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAXQ-5YBt9Rx9PV5k-G2jEylQ3LYZ8VXcj13RhJINcujnkSc2krmiy0fIOZJWHhD7K5hvJQux4K9NJ1HiDXXq0KqRpv4vGBShhmvYtRwdnMBLMYfK6PMs33MwwFFIIsyoU7peixKucgV3W6L3RAEoeaYNR72DeCVgZUFmqMFDmUmEXJ4-PrHIpCjHllZt8zg0_TM73hlehaboUKgiwhu-HSeoj6GeAJcsnWAhuQwpZQAH2AoKfsrmWFmm3jfTx2EoioN-H7LSeqlSQ"/>
<img alt="Precision Sensor" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCOPlhBevdfpCTyEzbT_WKTi1063rqAMW7bYbwsdj0wMjoYXmyPFeYxuCxEx4iO97P-XRWyO2roaHP4Eg7BzH1pTKSrq1JqDKCENzG9m-OXccJmRF-fFSMMiZqfpfBGhLX89ehyMt5T6R83-IEV-2TBkO-vSfj6waRvBDlLG-eJr98crouvWctuzvbl0WWgQC-Yh7RHtff698_wdwyE8RlcxBTgD7TG7X9kQJ1hk5kf0syfsUcCtO_hOyfcwF9cWJ5ndc2fidqMSr4"/>
<img alt="Aerial Drone Map" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDI0CtAuLholp4spccstOj6OxiIdWdY8vbQASEqvUHdPsIcUgHFz_7Pga9jHdUZ7ImFdnqYXNnTZtMBV8uC0m0MSSYnPaETx0wWxCw3plrbCVhNt-23ojZMj_nVrbifJd9Wi6QqbKs62FGEfUcy8a5xKodnsXACfO7TH-1rMe_BZNJWcmqWxj9WNnG2YShTBQNlMnhzxVlf7dFzRauhUyMAypcpPvVncZayu0eE9Ue9zbjtmUd82vkESbMgS6ODhM01qnOta-F_je4"/>
<img alt="Crop Diagnostic" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuAXQ-5YBt9Rx9PV5k-G2jEylQ3LYZ8VXcj13RhJINcujnkSc2krmiy0fIOZJWHhD7K5hvJQux4K9NJ1HiDXXq0KqRpv4vGBShhmvYtRwdnMBLMYfK6PMs33MwwFFIIsyoU7peixKucgV3W6L3RAEoeaYNR72DeCVgZUFmqMFDmUmEXJ4-PrHIpCjHllZt8zg0_TM73hlehaboUKgiwhu-HSeoj6GeAJcsnWAhuQwpZQAH2AoKfsrmWFmm3jfTx2EoioN-H7LSeqlSQ"/>
<img alt="Precision Sensor" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuCOPlhBevdfpCTyEzbT_WKTi1063rqAMW7bYbwsdj0wMjoYXmyPFeYxuCxEx4iO97P-XRWyO2roaHP4Eg7BzH1pTKSrq1JqDKCENzG9m-OXccJmRF-fFSMMiZqfpfBGhLX89ehyMt5T6R83-IEV-2TBkO-vSfj6waRvBDlLG-eJr98crouvWctuzvbl0WWgQC-Yh7RHtff698_wdwyE8RlcxBTgD7TG7X9kQJ1hk5kf0syfsUcCtO_hOyfcwF9cWJ5ndc2fidqMSr4"/>
<img alt="Aerial Drone Map" className="w-64 h-48 object-cover rounded-2xl shrink-0 shadow-sm" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDI0CtAuLholp4spccstOj6OxiIdWdY8vbQASEqvUHdPsIcUgHFz_7Pga9jHdUZ7ImFdnqYXNnTZtMBV8uC0m0MSSYnPaETx0wWxCw3plrbCVhNt-23ojZMj_nVrbifJd9Wi6QqbKs62FGEfUcy8a5xKodnsXACfO7TH-1rMe_BZNJWcmqWxj9WNnG2YShTBQNlMnhzxVlf7dFzRauhUyMAypcpPvVncZayu0eE9Ue9zbjtmUd82vkESbMgS6ODhM01qnOta-F_je4"/>
</div>
</section>
{/*  END: PhotoGallery  */}
{/*  BEGIN: Testimonial  */}
<section className="py-24 bg-brand-bg">
<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
<p className="text-2xl md:text-3xl font-light italic text-gray-800 leading-relaxed">
        "Since using the AI Agri Platform, I no longer guess when to spray fertilizers. The app tells me exactly when, reducing my chemical use by 30% and boosting my harvest yield."
      </p>
<div className="mt-8">
<p className="text-sm font-bold text-gray-900 uppercase tracking-widest">— Rajesh Kumar, Wheat Farmer, Punjab</p>
</div>
</div>
</section>
{/*  END: Testimonial  */}
{/*  BEGIN: FooterCTA  */}
<section className="bg-brand-primary py-20 text-center">
<h2 className="text-3xl font-bold text-white mb-6">Start Using AI Agri Platform Today</h2>
<a className="inline-block bg-white text-brand-primary px-8 py-3.5 rounded-full text-base font-semibold shadow-lg hover:bg-gray-100 transition" href="#">Get Started Now</a>
</section>
{/*  END: FooterCTA  */}
{/*  BEGIN: Footer  */}

{/*  END: Footer  */}
</main>
  );
}