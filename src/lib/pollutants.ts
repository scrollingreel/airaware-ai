import type { PollutantKey } from "@/types/airQuality";

export interface PollutantGuideInfo {
  key: PollutantKey;
  name: string;
  formula: string;
  unit: string;
  who24hGuideline: number;
  whoNote: string;
  whatItIs: string;
  commonSources: string[];
  whyItMatters: string;
  exposureReduction: string[];
}

export const POLLUTANT_GUIDES: Record<PollutantKey, PollutantGuideInfo> = {
  pm2_5: {
    key: "pm2_5",
    name: "Fine Particulate Matter",
    formula: "PM2.5",
    unit: "μg/m³",
    who24hGuideline: 15,
    whoNote: "WHO 2021 24-hour guideline: 15 μg/m³",
    whatItIs:
      "Microscopic solid droplets and particles smaller than 2.5 micrometers — about 30 times thinner than a human hair.",
    commonSources: [
      "Vehicle exhaust & brake/tire wear",
      "Biomass burning, crop residue & wood smoke",
      "Power plants, construction dust & industrial emissions",
      "Indoor cooking smoke and incense",
    ],
    whyItMatters:
      "Because PM2.5 particles are so small, they bypass upper airway defenses, reach deep into the lungs, and can aggravate asthma, coughing, and cardiovascular strain.",
    exposureReduction: [
      "Wear a well-fitted N95, KN95, or FFP2 respirator during high-PM2.5 hours.",
      "Keep windows closed during pollution peaks and use a HEPA air purifier indoors.",
      "Move vigorous cardio workouts indoors when PM2.5 rises above 35 μg/m³.",
      "Use kitchen exhaust ventilation while frying or grilling.",
    ],
  },
  pm10: {
    key: "pm10",
    name: "Coarse Particulate Matter",
    formula: "PM10",
    unit: "μg/m³",
    who24hGuideline: 45,
    whoNote: "WHO 2021 24-hour guideline: 45 μg/m³",
    whatItIs:
      "Inhalable dust, pollen fragments, and mineral particles 10 micrometers or smaller.",
    commonSources: [
      "Unpaved roads and re-suspended street dust",
      "Construction sites and demolition activity",
      "Windblown soil and regional dust storms",
      "Pollen and agricultural activity",
    ],
    whyItMatters:
      "PM10 irritates the eyes, nose, throat, and upper airways, especially during windy, dusty conditions or near busy roads and construction zones.",
    exposureReduction: [
      "Avoid jogging or walking closely alongside dusty arterial roads or construction corridors.",
      "Wear wrap-around glasses and a fitted particulate mask during dust events.",
      "Damp-mop indoor floors instead of dry sweeping to avoid re-suspending dust.",
    ],
  },
  ozone: {
    key: "ozone",
    name: "Ground-Level Ozone",
    formula: "O3",
    unit: "μg/m³",
    who24hGuideline: 100,
    whoNote: "WHO 2021 8-hour daily max guideline: 100 μg/m³",
    whatItIs:
      "A reactive gas formed near the ground when sunlight triggers chemical reactions between vehicle/industrial emissions (NOx and VOCs).",
    commonSources: [
      "Photochemical reaction of traffic & industrial emissions in sunlight",
      "Peaks most often on warm, sunny afternoons",
    ],
    whyItMatters:
      "Unlike upper-atmosphere ozone, ground-level ozone irritates airway linings, reduces lung comfort during deep breathing, and triggers symptoms in people with asthma.",
    exposureReduction: [
      "Schedule outdoor runs or cycling early in the morning or after sunset when sunlight-driven ozone drops.",
      "Note: standard dust masks do NOT filter ozone gas — timing your outdoor window matters most.",
      "Shorten intense midday outdoor workouts on hot, bright days with rising O3.",
    ],
  },
  nitrogen_dioxide: {
    key: "nitrogen_dioxide",
    name: "Nitrogen Dioxide",
    formula: "NO2",
    unit: "μg/m³",
    who24hGuideline: 25,
    whoNote: "WHO 2021 24-hour guideline: 25 μg/m³",
    whatItIs:
      "A sharp, combustion-related gas closely tied to dense urban road traffic and fuel burning.",
    commonSources: [
      "Diesel and petrol vehicle exhaust along busy roadways",
      "Power generation and industrial boilers",
      "Unvented gas stoves or heaters indoors",
    ],
    whyItMatters:
      "NO2 concentrations drop sharply just a block or two away from heavy traffic; high levels irritate airways and heighten sensitivity to allergens and respiratory infections.",
    exposureReduction: [
      "Walk or cycle along quiet residential streets, parks, or greenways rather than congested highways.",
      "Avoid idling inside traffic queues with car windows rolled down; switch A/C to recirculate in heavy traffic.",
      "Always turn on range hood ventilation when cooking on gas burners.",
    ],
  },
  sulphur_dioxide: {
    key: "sulphur_dioxide",
    name: "Sulphur Dioxide",
    formula: "SO2",
    unit: "μg/m³",
    who24hGuideline: 40,
    whoNote: "WHO 2021 24-hour guideline: 40 μg/m³",
    whatItIs:
      "A pungent colorless gas emitted when sulphur-containing fuels such as coal or heavy oil are burned.",
    commonSources: [
      "Coal-fired power plants and industrial smelters",
      "Heavy shipping fuels and brick kilns",
      "Backup diesel generators",
    ],
    whyItMatters:
      "SO2 acts quickly on the upper respiratory tract and can provoke sudden airway tightening, especially in people with asthma during outdoor exertion.",
    exposureReduction: [
      "Stay indoors with windows sealed if an industrial plume or generator exhaust raises SO2.",
      "Carry prescribed rescue inhalers if you have asthma and notice sharp air irritation.",
      "Avoid exercising downwind of heavy industrial corridors.",
    ],
  },
  carbon_monoxide: {
    key: "carbon_monoxide",
    name: "Carbon Monoxide",
    formula: "CO",
    unit: "μg/m³",
    who24hGuideline: 4000,
    whoNote: "WHO 2021 24-hour guideline: 4,000 μg/m³ (4 mg/m³)",
    whatItIs:
      "An odorless gas produced by incomplete combustion of carbon fuels.",
    commonSources: [
      "Congested traffic, idling engines, and enclosed parking garages",
      "Solid-fuel heaters, charcoal grills, and poorly ventilated burners",
    ],
    whyItMatters:
      "Carbon monoxide reduces oxygen delivery in the bloodstream, which makes sustained cardiovascular exertion riskier for people with heart conditions.",
    exposureReduction: [
      "Avoid exercising near enclosed roadways, tunnels, or idling traffic bottlenecks.",
      "Never run fuel-burning generators, charcoal grills, or engines indoors or in garages.",
      "Maintain home CO detectors and ensure combustion appliances are properly vented.",
    ],
  },
};

export const POLLUTANT_ORDER: PollutantKey[] = [
  "pm2_5",
  "pm10",
  "ozone",
  "nitrogen_dioxide",
  "sulphur_dioxide",
  "carbon_monoxide",
];
