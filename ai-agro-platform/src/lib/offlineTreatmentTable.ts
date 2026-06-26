export interface OfflineTreatment {
  disease: string;
  severity: string;
  description: string;
  treatment: {
    chemical: string;
    organic: string;
    preventive: string;
  };
  costEstimate: string;
  urgency: string;
}

export const OFFLINE_TREATMENTS: Record<string, OfflineTreatment> = {
  "apple_scab": {
    disease: "Apple Scab",
    severity: "Moderate",
    description: "Fungal disease causing dark, scabby lesions on leaves and fruit.",
    treatment: {
      chemical: "Fungicide (e.g., Captan or Mancozeb) application.",
      organic: "Neem oil spray; prune infected branches.",
      preventive: "Plant resistant varieties; ensure  very good air circulation."
    },
    costEstimate: "₹800 - ₹1500 per acre",
    urgency: "Medium"
  },
  "bacterial_spot": {
    disease: "Bacterial Spot",
    severity: "Severe",
    description: "Bacterial infection causing water-soaked spots on leaves.",
    treatment: {
      chemical: "Copper-based bactericides.",
      organic: "Diluted vinegar spray (with caution); compost tea.",
      preventive: "Crop rotation; avoid overhead watering."
    },
    costEstimate: "₹500 - ₹1200 per acre",
    urgency: "High"
  },
  "early_blight": {
    disease: "Early Blight",
    severity: "Moderate",
    description: "Fungal disease characterized by bullseye-patterned spots on lower leaves.",
    treatment: {
      chemical: "Chlorothalonil or Copper fungicides.",
      organic: "Bacillus subtilis-based biofungicides.",
      preventive: "Remove infected plant debris; crop rotation."
    },
    costEstimate: "₹600 - ₹1000 per acre",
    urgency: "Medium"
  },
  "late_blight": {
    disease: "Late Blight",
    severity: "Critical",
    description: "Devastating water mold causing rapid foliage collapse and tuber/fruit rot.",
    treatment: {
      chemical: "Mancozeb, Metalaxyl-M (apply immediately upon detection).",
      organic: "Copper spray; destroy infected plants immediately.",
      preventive: "Plant certified disease-free seeds; avoid excess moisture."
    },
    costEstimate: "₹1000 - ₹2000 per acre",
    urgency: "Critical"
  },
  "leaf_mold": {
    disease: "Leaf Mold",
    severity: "Mild",
    description: "Fungus thriving in high humidity, causing pale green/yellow spots.",
    treatment: {
      chemical: "Triazole or Strobilurin fungicides.",
      organic: "Improve ventilation; neem oil.",
      preventive: "Space plants well; avoid wetting leaves."
    },
    costEstimate: "₹400 - ₹800 per acre",
    urgency: "Low"
  },
  "powdery_mildew": {
    disease: "Powdery Mildew",
    severity: "Moderate",
    description: "White powdery fungal growth on the upper surface of leaves.",
    treatment: {
      chemical: "Sulfur-based fungicides or Myclobutanil.",
      organic: "Baking soda solution or milk spray.",
      preventive: "Ensure adequate sunlight and spacing."
    },
    costEstimate: "₹500 - ₹900 per acre",
    urgency: "Medium"
  },
  "rust": {
    disease: "Rust",
    severity: "Moderate",
    description: "Fungal disease causing rust-colored pustules on leaves.",
    treatment: {
      chemical: "Propiconazole or Azoxystrobin.",
      organic: "Neem oil or sulfur sprays.",
      preventive: "Remove alternate hosts; clear plant debris."
    },
    costEstimate: "₹600 - ₹1100 per acre",
    urgency: "Medium"
  },
  "unknown": {
    disease: "Generic Anomaly / Unknown Pattern",
    severity: "Unknown",
    description: "The on-device model detected an anomaly, but cannot classify the specific disease offline. Please connect to the internet for a detailed AI diagnosis.",
    treatment: {
      chemical: "Consult a local agronomist before applying chemicals.",
      organic: "Isolate the affected plant if possible.",
      preventive: "Ensure balanced watering and check for pests."
    },
    costEstimate: "N/A",
    urgency: "Low"
  }
};

export function getOfflineTreatment(className: string): OfflineTreatment {
  const normalizedClass = className.toLowerCase().replace(/[^a-z0-9]/g, '_');
  
  for (const key of Object.keys(OFFLINE_TREATMENTS)) {
    if (normalizedClass.includes(key) || key.includes(normalizedClass)) {
      return OFFLINE_TREATMENTS[key];
    }
  }
  
  return OFFLINE_TREATMENTS["unknown"];
}
