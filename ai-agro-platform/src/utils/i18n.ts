import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: {
                translation: {
                    navbar: {
                        home: "Home",
                        solutions: "Solutions",
                        features: "AI Features",
                        impact: "Impact",
                        about: "About",
                        contact: "Contact",
                        getStarted: "Get Started"
                    },
                    welcome: "Welcome to Satyam Agro Tech",
                    hero: {
                        title: "Empowering Farmers with AI Technology",
                        subtitle: "Boost your crop yield and income with our advanced AI solutions.",
                        cta: "Get Started",
                        secondaryCta: "Learn More"
                    },
                    services: {
                        title: "Our Smart Services",
                        disease: {
                            title: "Crop Disease Detection",
                            desc: "Instant diagnosis with AI. Just upload a photo."
                        },
                        market: {
                            title: "Market Price Insights",
                            desc: "Real-time mandi rates and price predictions."
                        },
                        weather: {
                            title: "Weather & Alerts",
                            desc: "Accurate forecasts and critical weather alerts."
                        },
                        expert: {
                            title: "Expert Consultation",
                            desc: "Connect with agriculture experts for advice."
                        }
                    },
                    about: {
                        title: "About Satyam Agro Tech",
                        desc: "We are dedicated to transforming agriculture through technology. Our mission is to make smart farming accessible to every farmer in India.",
                        cta: "Read Our Story",
                        mission: {
                            title: "Our Mission",
                            desc: "To empower every Indian farmer with accessible, state-of-the-art AI technology that increases yield, reduces waste, and maximizes profit."
                        },
                        vision: {
                            title: "Our Vision",
                            desc: "A future where technology and tradition work hand-in-hand to create a sustainable and prosperous agricultural ecosystem."
                        },
                        members: {
                            ceo: "Satyam Wagaskar",
                            ceoRole: "Founder & CEO",
                            cto: "Chetan Gawali",
                            ctoRole: "Chief Technology Officer",
                            expert: "Dr. Yash Mohare",
                            expertRole: "Lead Agricultural Scientist"
                        }
                    },
                    contact: {
                        title: "Contact Us",
                        desc: "Get in touch with us for any queries or support.",
                        form: {
                            name: "Full Name",
                            phone: "Phone Number",
                            message: "Message",
                            submit: "Send Message"
                        },
                        info: {
                            address: "Address",
                            email: "Email",
                            phone: "Phone"
                        }
                    },
                    auth: {
                        login: {
                            title: "Farmer Login",
                            phone: "Enter Mobile Number",
                            otp: "Enter OTP",
                            sendOtp: "Send OTP",
                            verify: "Verify & Login",
                            noAccount: "Don't have an account?",
                            register: "Register Here"
                        },
                        register: {
                            title: "Farmer Registration",
                            name: "Full Name",
                            location: "District / City",
                            submit: "Register"
                        }
                    },
                    dashboard: {
                        welcome: "Welcome back, {{name}}",
                        weather: {
                            title: "Weather Today",
                            temp: "Temperature",
                            humidity: "Humidity"
                        },
                        scans: {
                            title: "Recent Scans",
                            healthy: "Healthy",
                            disease: "Disease Detected",
                            viewAll: "View All"
                        },
                        nav: {
                            home: "Dashboard",
                            crops: "My Crops",
                            market: "Market Prices",
                            settings: "Settings"
                        },
                        ai: {
                            disease: {
                                title: "Crop Doctor",
                                upload: "Click to Upload Crop Image",
                                analyzing: "Analyzing...",
                                result: "Analysis Result",
                                cure: "Recommended Treatment",
                                confidence: "Confidence"
                            },
                            fertilizer: {
                                title: "Fertilizer Calculator",
                                nitrogen: "Nitrogen (N)",
                                phosphorus: "Phosphorus (P)",
                                potassium: "Potassium (K)",
                                soilType: "Soil Type",
                                crop: "Crop to Grow",
                                calculate: "Get Recommendation",
                                recommendation: "Recommended Fertilizer",
                                soils: {
                                    clay: "Clay",
                                    sandy: "Sandy",
                                    loam: "Loamy",
                                    black: "Black"
                                }
                            }
                        },
                        market: {
                            title: "Market Prices",
                            search: "Search Crop or Mandi",
                            table: {
                                crop: "Crop",
                                mandi: "Mandi",
                                price: "Price (₹/Qtl)",
                                change: "Chance"
                            },
                            chart: {
                                title: "Price Trends (Last 7 Days)"
                            }
                        },
                        weatherPage: {
                            pageTitle: "Weather Forecast",
                            current: "Current Weather",
                            forecast: "5-Day Forecast",
                            alerts: "Critical Alerts",
                            wind: "Wind Speed",
                            humidity: "Humidity",
                            pressure: "Pressure",
                            alertTitle: "Alert",
                        }
                    },
                    cta: {
                        title: "Ready to Modernize Your Farm?",
                        desc: "Join thousands of farmers using Satyam Agro Tech today.",
                        button: "Register Now"
                    }
                }
            },
            hi: {
                translation: {
                    navbar: {
                        home: "होम",
                        solutions: "समाधान",
                        features: "एआई विशेषताएं",
                        impact: "प्रभाव",
                        about: "हमारे बारे में",
                        contact: "संपर्क",
                        getStarted: "शुरू करें"
                    },
                    welcome: "सत्यम एग्रो टेक में आपका स्वागत है",
                    hero: {
                        title: "एआई तकनीक के साथ किसानों को सशक्त बनाना",
                        subtitle: "हमारे उन्नत एआई समाधानों के साथ अपनी फसल की उपज और आय बढ़ाएं।",
                        cta: "शुरू करें",
                        secondaryCta: "और जानें"
                    },
                    services: {
                        title: "हमारी स्मार्ट सेवाएं",
                        disease: {
                            title: "फसल रोग पहचान",
                            desc: "एआई के साथ तुरंत निदान। बस एक फोटो अपलोड करें।"
                        },
                        market: {
                            title: "बाजार भाव की जानकारी",
                            desc: "वास्तविक समय मंडी दरें और मूल्य भविष्यवाणियां।"
                        },
                        weather: {
                            title: "मौसम और अलर्ट",
                            desc: "सटीक पूर्वानुमान और महत्वपूर्ण मौसम अलर्ट।"
                        },
                        expert: {
                            title: "विशेषज्ञ परामर्श",
                            desc: "सलाह के लिए कृषि विशेषज्ञों से जुड़ें।"
                        }
                    },
                    about: {
                        title: "सत्यम एग्रो टेक के बारे में",
                        desc: "हम प्रौद्योगिकी के माध्यम से कृषि को बदलने के लिए समर्पित हैं। हमारा मिशन भारत के हर किसान के लिए स्मार्ट खेती को सुलभ बनाना है।",
                        cta: "हमारी कहानी पढ़ें",
                        mission: {
                            title: "हमारा मिशन",
                            desc: "हर भारतीय किसान को सुलभ, अत्याधुनिक एआई तकनीक से सशक्त बनाना जो उपज बढ़ाए, बर्बादी कम करे और मुनाफा अधिकतम करे।"
                        },
                        vision: {
                            title: "हमारी दृष्टि",
                            desc: "एक ऐसा भविष्य जहां तकनीक और परंपरा मिलकर एक टिकाऊ और समृद्ध कृषि पारिस्थितिकी तंत्र बनाएं।"
                        },
                        members: {
                            ceo: "सत्यम वागस्कर",
                            ceoRole: "संस्थापक और सीईओ",
                            cto: "चेतन गवली",
                            ctoRole: "मुख्य प्रौद्योगिकी अधिकारी",
                            expert: "डॉ. यश मोहरे",
                            expertRole: "प्रमुख कृषि वैज्ञानिक"
                        }
                    },
                    contact: {
                        title: "हमसे संपर्क करें",
                        desc: "किसी भी प्रश्न या सहायता के लिए हमसे संपर्क करें।",
                        form: {
                            name: "पूरा नाम",
                            phone: "फ़ोन नंबर",
                            message: "संदेश",
                            submit: "संदेश भेजें"
                        },
                        info: {
                            address: "पता",
                            email: "ईमेल",
                            phone: "फ़ोन"
                        }
                    },
                    auth: {
                        login: {
                            title: "किसान लॉगिन",
                            phone: "मोबाइल नंबर दर्ज करें",
                            otp: "ओटीपी दर्ज करें",
                            sendOtp: "ओटीपी भेजें",
                            verify: "सत्यापित करें और लॉगिन करें",
                            noAccount: "खाता नहीं है?",
                            register: "यहाँ रजिस्टर करें"
                        },
                        register: {
                            title: "किसान पंजीकरण",
                            name: "पूरा नाम",
                            location: "ज़िला / शहर",
                            submit: "रजिस्टर करें"
                        }
                    },
                    dashboard: {
                        welcome: "वापसी पर स्वागत है, {{name}}",
                        weather: {
                            title: "आज का मौसम",
                            temp: "तापमान",
                            humidity: "नमी"
                        },
                        scans: {
                            title: "हाल के स्कैन",
                            healthy: "स्वस्थ",
                            disease: "रोग का पता चला",
                            viewAll: "सभी देखें"
                        },
                        nav: {
                            home: "डैशबोर्ड",
                            crops: "मेरी फसलें",
                            market: "बाजार भाव",
                            settings: "सेटिंग्स"
                        },
                        ai: {
                            disease: {
                                title: "फसल डॉक्टर",
                                upload: "फसल की छवि अपलोड करने के लिए क्लिक करें",
                                analyzing: "विश्लेषण कर रहा है...",
                                result: "विश्लेषण परिणाम",
                                cure: "अनुशंसित उपचार",
                                confidence: "आत्मविश्वास"
                            },
                            fertilizer: {
                                title: "उर्वरक कैलकुलेटर",
                                nitrogen: "नाइट्रोजन (N)",
                                phosphorus: "फास्फोरस (P)",
                                potassium: "पोटेशियम (K)",
                                soilType: "मिट्टी का प्रकार",
                                crop: "फसल",
                                calculate: "अनुशंसा प्राप्त करें",
                                recommendation: "अनुशंसित उर्वरक",
                                soils: {
                                    clay: "चिकनी मिट्टी",
                                    sandy: "रेतीली मिट्टी",
                                    loam: "दोमट मिट्टी",
                                    black: "काली मिट्टी"
                                }
                            }
                        },
                        market: {
                            title: "बाजार भाव",
                            search: "फसल या मंडी खोजें",
                            table: {
                                crop: "फसल",
                                mandi: "मंडी",
                                price: "मूल्य (₹/क्विंटल)",
                                change: "बदलाव"
                            },
                            chart: {
                                title: "मूल्य रुझान (पिछले 7 दिन)"
                            }
                        },
                        weatherPage: {
                            pageTitle: "मौसम पूर्वानुमान",
                            current: "वर्तमान मौसम",
                            forecast: "5-दिवसीय पूर्वानुमान",
                            alerts: "महत्वपूर्ण अलर्ट",
                            wind: "हवा की गति",
                            humidity: "नमी",
                            pressure: "दबाव",
                            alertTitle: "अलर्ट",
                        }
                    },
                    cta: {
                        title: "क्या आप अपने खेत को आधुनिक बनाने के लिए तैयार हैं?",
                        desc: "आज ही सत्यम एग्रो टेक का उपयोग करने वाले हजारों किसानों में शामिल हों।",
                        button: "अभी पंजीकरण करें"
                    }
                }
            },
            mr: {
                translation: {
                    navbar: {
                        home: "मुख्यपृष्ठ",
                        solutions: "उपाय",
                        features: "एआय वैशिष्ट्ये",
                        impact: "प्रभाव",
                        about: "आमच्याबद्दल",
                        contact: "संपर्क",
                        getStarted: "सुरू करा"
                    },
                    welcome: "सत्यम ऍग्रो टेक मध्ये आपले स्वागत आहे",
                    hero: {
                        title: "एआय तंत्रज्ञानासह शेतकऱ्यांना सक्षम करणे",
                        subtitle: "आमच्या प्रगत एआय सोल्यूशन्ससह आपल्या पिकाचे उत्पादन आणि उत्पन्न वाढवा.",
                        cta: "सुरू करा",
                        secondaryCta: "अधिक जाणून घ्या"
                    },
                    services: {
                        title: "आमच्या स्मार्ट सेवा",
                        disease: {
                            title: "पीक रोग निदान",
                            desc: "एआय सह त्वरित निदान. फक्त एक फोटो अपलोड करा."
                        },
                        market: {
                            title: "बाजार भाव माहिती",
                            desc: "रिअल-टाइम मंडी दर आणि किंमत अंदाज."
                        },
                        weather: {
                            title: "हवामान आणि इशारे",
                            desc: "अचूक अंदाज आणि गंभीर हवामान इशारे."
                        },
                        expert: {
                            title: "तज्ञांचा सल्ला",
                            desc: "सल्ल्यासाठी कृषी तज्ञांशी संपर्क साधा."
                        }
                    },
                    about: {
                        title: "सत्यम ऍग्रो टेक बद्दल",
                        desc: "आम्ही तंत्रज्ञानाद्वारे शेती बदलण्यासाठी समर्पित आहोत. आमचे ध्येय भारतातील प्रत्येक शेतकऱ्यासाठी स्मार्ट शेती सुलभ करणे आहे.",
                        cta: "आमची कथा वाचा",
                        mission: {
                            title: "आमचे मिशन",
                            desc: "प्रत्येक भारतीय शेतकऱ्याला सुलभ, अत्याधुनिक एआय तंत्रज्ञानाने सक्षम करणे ज्यामुळे उत्पादन वाढेल, नासाडी कमी होईल आणि नफा वाढेल."
                        },
                        vision: {
                            title: "आमची दृष्टी",
                            desc: "असे भविष्य जेथे तंत्रज्ञान आणि परंपरा हातात हात घालून शाश्वत आणि समृद्ध कृषी परिसंस्था निर्माण करतील."
                        },
                        members: {
                            ceo: "सत्यम वागस्कर",
                            ceoRole: "संस्थापक आणि सीईओ",
                            cto: "चेतन गवली",
                            ctoRole: "मुख्य तंत्रज्ञान अधिकारी",
                            expert: "डॉ. यश मोहरे",
                            expertRole: "प्रमुख कृषी शास्त्रज्ञ"
                        }
                    },
                    contact: {
                        title: "आमच्याशी संपर्क साधा",
                        desc: "कोणत्याही प्रश्नांसाठी किंवा समर्थनासाठी आमच्याशी संपर्क साधा.",
                        form: {
                            name: "पूर्ण नाव",
                            phone: "फोन नंबर",
                            message: "संदेश",
                            submit: "संदेश पाठवा"
                        },
                        info: {
                            address: "पत्ता",
                            email: "ईमेल",
                            phone: "फोन"
                        }
                    },
                    auth: {
                        login: {
                            title: "शेतकरी लॉगिन",
                            phone: "मोबाईल नंबर टाका",
                            otp: "ओटीपी टाका",
                            sendOtp: "ओटीपी पाठवा",
                            verify: "सत्यापित करा आणि लॉगिन करा",
                            noAccount: "खाते नाही?",
                            register: "येथे नोंदणी करा"
                        },
                        register: {
                            title: "शेतकरी नोंदणी",
                            name: "पूर्ण नाव",
                            location: "जिल्हा / शहर",
                            submit: "नोंदणी करा"
                        }
                    },
                    dashboard: {
                        welcome: "पुन्हा स्वागत आहे, {{name}}",
                        weather: {
                            title: "आजचे हवामान",
                            temp: "तापमान",
                            humidity: "आर्द्रता"
                        },
                        scans: {
                            title: "अलीकडील स्कॅन",
                            healthy: "निरोगी",
                            disease: "रोग आढळला",
                            viewAll: "सर्व पहा"
                        },
                        nav: {
                            home: "डॅशबोर्ड",
                            crops: "माझी पिके",
                            market: "बाजार भाव",
                            settings: "सेटिंग्ज"
                        },
                        ai: {
                            disease: {
                                title: "पीक डॉक्टर",
                                upload: "पीक प्रतिमा अपलोड करण्यासाठी क्लिक करा",
                                analyzing: "विश्लेषण करत आहे...",
                                result: "विश्लेषण परिणाम",
                                cure: "शिफारस केलेला उपचार",
                                confidence: "खात्री"
                            },
                            fertilizer: {
                                title: "खत कॅल्क्युलेटर",
                                nitrogen: "नायट्रोजन (N)",
                                phosphorus: "फॉस्फरस (P)",
                                potassium: "पोटॅशियम (K)",
                                soilType: "मातीचा प्रकार",
                                crop: "पीक",
                                calculate: "शिफारस मिळवा",
                                recommendation: "शिफारस केलेले खत",
                                soils: {
                                    clay: "चिकनमाती",
                                    sandy: "वाळू",
                                    loam: "गाळाची माती",
                                    black: "कापसाची काळी माती"
                                }
                            }
                        },
                        market: {
                            title: "बाजार भाव",
                            search: "पीक किंवा मंडी शोधा",
                            table: {
                                crop: "पीक",
                                mandi: "मंडी",
                                price: "किंमत (₹/क्विंटल)",
                                change: "बदल"
                            },
                            chart: {
                                title: "किंमत ट्रेंड (गेले ७ दिवस)"
                            }
                        },
                        weatherPage: {
                            pageTitle: "हवामान अंदाज",
                            current: "सध्याचे हवामान",
                            forecast: "५ दिवसांचा अंदाज",
                            alerts: "गंभीर इशारे",
                            wind: "वाऱ्याचा वेग",
                            humidity: "आर्द्रता",
                            pressure: "दाब",
                            alertTitle: "इशारा",
                        }
                    },
                    cta: {
                        title: "आपली शेती आधुनिक करण्यास तयार आहात?",
                        desc: "आजच सत्यम ऍग्रो टेक वापरणाऱ्या हजारो शेतकऱ्यांमध्ये सामील व्हा.",
                        button: "आता नोंदणी करा"
                    }
                }
            }
        },
        lng: 'en', // Force English to prevent hydration mismatch
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false,
        },
    });

export default i18n;
