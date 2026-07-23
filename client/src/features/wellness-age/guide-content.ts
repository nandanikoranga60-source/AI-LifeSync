import {
  Scale,
  Moon,
  Dumbbell,
  Droplets,
  Salad,
  Brain,
  CircleSlash,
  Wine,
  HeartPulse,
  Activity,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export interface GuideEntry {
  icon: LucideIcon;
  /** Why this factor affects your wellness age / long-term health. */
  why: string;
  /** Concrete, evidence-informed actions. */
  whatToDo: string[];
}

/**
 * Per-factor guidance keyed by the model's factor names. Educational lifestyle
 * advice only — medical factors point back to a clinician.
 */
export const GUIDE: Record<string, GuideEntry> = {
  'Body mass index': {
    icon: Scale,
    why: 'A BMI outside the healthy range (18.5–24.9) is linked over time to more strain on the heart, blood vessels and metabolism. Excess body fat — especially around the waist — raises the risk of high blood pressure, type 2 diabetes and heart disease, while being underweight can weaken immunity and bones.',
    whatToDo: [
      'Aim for gradual change (about 0.25–0.5 kg per week) rather than crash diets.',
      'Build meals around protein and vegetables to stay full on fewer calories.',
      'Add 2 strength sessions a week to preserve muscle as you change weight.',
      'Prioritize sleep — poor sleep drives appetite and cravings.',
    ],
  },
  Sleep: {
    icon: Moon,
    why: 'Sleep is when your body repairs tissue, balances hormones, clears metabolic waste from the brain and consolidates memory. Regularly getting less than 7 hours is associated with weight gain, higher blood pressure, weaker immunity and low mood.',
    whatToDo: [
      'Keep a consistent sleep and wake time — even on weekends.',
      'Avoid caffeine after early afternoon and heavy meals late at night.',
      'Wind down with 30 screen-free minutes before bed.',
      'Keep the room cool, dark and quiet.',
    ],
  },
  'Physical activity': {
    icon: Dumbbell,
    why: 'Regular movement is one of the strongest protectors of long-term health. It improves heart and lung fitness, insulin sensitivity, mood and sleep, and is linked to a longer, healthier life. A sedentary routine does the opposite.',
    whatToDo: [
      'Target about 150 minutes of moderate activity per week (e.g. brisk walking).',
      'Add 2 strength sessions covering the major muscle groups.',
      'Break up long sitting with a few minutes of movement each hour.',
      'Pick something you enjoy — consistency beats intensity.',
    ],
  },
  Hydration: {
    icon: Droplets,
    why: 'Water supports circulation, temperature control, joint lubrication and kidney function. Even mild dehydration can sap energy, focus and physical performance.',
    whatToDo: [
      'Aim for roughly 2 litres a day, more when active or in the heat.',
      'Keep a bottle within reach as a visual cue.',
      'Have a glass of water with each meal.',
      'Use urine colour (pale straw) as a simple hydration check.',
    ],
  },
  Nutrition: {
    icon: Salad,
    why: 'What you eat shapes inflammation, weight, blood sugar and disease risk. Diets high in ultra-processed foods and added sugar are linked to worse outcomes, while whole-food, fibre-rich diets are protective.',
    whatToDo: [
      'Fill half your plate with vegetables and fruit.',
      'Choose whole grains, legumes and lean protein.',
      'Cut back on ultra-processed snacks and sugary drinks.',
      'Cook at home more often so you control ingredients.',
    ],
  },
  Stress: {
    icon: Brain,
    why: 'Short-term stress is normal, but chronic stress keeps cortisol and adrenaline elevated, which over time raises blood pressure, disrupts sleep, increases inflammation and drives unhealthy coping habits.',
    whatToDo: [
      'Practice a few minutes of slow breathing when stress spikes.',
      'Protect boundaries around work and rest.',
      'Move your body — even a short walk lowers stress hormones.',
      'Stay socially connected, and seek professional support if stress feels unmanageable.',
    ],
  },
  Smoking: {
    icon: CircleSlash,
    why: 'Smoking is among the single biggest accelerators of biological ageing. It damages the lungs, heart and blood vessels and raises the risk of many cancers. The good news: risk starts falling within weeks of quitting and keeps improving for years.',
    whatToDo: [
      'Set a quit date and tell people who can support you.',
      'Ask a pharmacist or doctor about nicotine replacement or medication.',
      'Identify your triggers and plan alternatives in advance.',
      'Use a national quit line or app for structured support.',
    ],
  },
  Alcohol: {
    icon: Wine,
    why: 'Alcohol affects the liver, sleep quality, blood pressure and long-term cancer risk. Less is better, and even a few alcohol-free days a week reduce the cumulative load.',
    whatToDo: [
      'Keep several alcohol-free days each week.',
      'Choose smaller measures and pace yourself.',
      'Alternate alcoholic drinks with water.',
      'Track your weekly intake so it stays intentional.',
    ],
  },
  'Blood pressure': {
    icon: HeartPulse,
    why: 'High blood pressure quietly strains your arteries and heart and is a leading risk factor for stroke and heart disease. Because it usually has no symptoms, small consistent habits and monitoring matter.',
    whatToDo: [
      'Reduce salt and eat more potassium-rich fruit and vegetables.',
      'Stay active and keep a healthy weight.',
      'Limit alcohol and manage stress.',
      'Monitor your readings and discuss them with a clinician.',
    ],
  },
  'Blood sugar': {
    icon: Activity,
    why: 'Elevated fasting glucose signals that your body is struggling to manage blood sugar — an early warning for type 2 diabetes and cardiovascular risk. It is often reversible with lifestyle changes when caught early.',
    whatToDo: [
      'Cut back on refined carbs and sugary drinks.',
      'Pair carbohydrates with fibre, protein or healthy fat.',
      'Take a short walk after meals to blunt glucose spikes.',
      'Discuss testing and a plan with a healthcare professional.',
    ],
  },
};

export const GUIDE_FALLBACK: GuideEntry = {
  icon: Sparkles,
  why: 'This factor contributes to your overall wellness picture.',
  whatToDo: ['Small, consistent improvements here support a lower wellness age.'],
};
