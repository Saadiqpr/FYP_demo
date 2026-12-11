import { AppLanguage, AppView } from "@/types/buildops";

export const NAV_LABELS: Record<
  AppLanguage,
  Record<AppView | "copilot", { label: string; sub: string }>
> = {
  en: {
    dashboard: { label: "Home", sub: "Overview & Store" },
    planner: { label: "Floor Plan", sub: "Rooms & Schedule" },
    twin3d: { label: "3D Building", sub: "Walk & X-Ray Modes" },
    money: { label: "Money", sub: "Budget & Payments" },
    voice: { label: "Speak & Photo", sub: "Voice & Photo Check" },
    copilot: { label: "Ask BuildOps", sub: "Smart Helper" },
  },
  ur: {
    dashboard: { label: "Ghar (Home)", sub: "Kaam aur Stock" },
    planner: { label: "Naqsha (Plan)", sub: "Kamray aur Schedule" },
    twin3d: { label: "3D Imarat", sub: "Andar Chalein & X-Ray" },
    money: { label: "Paisay (Money)", sub: "Kharch aur Thekedar" },
    voice: { label: "Bolein & Tasveer", sub: "Awaz aur Photo Check" },
    copilot: { label: "Madad (Helper)", sub: "Fauri Mashwara" },
  },
};

export const UI_TEXT: Record<
  AppLanguage,
  {
    whatsappBtn: string;
    workDone: string;
    moneySpent: string;
    healthScore: string;
    openProblems: string;
    nextPayment: string;
    openFullReport: string;
    readyToPay: string;
    stoppedCheckPhoto: string;
    floorProgressTitle: string;
    moneyChartTitle: string;
    siteStoreTitle: string;
    liveUpdatesTitle: string;
    walkInside: string;
    exitWalkMode: string;
    workProgressLens: string;
    cracksLens: string;
    earthquakeLens: string;
    fixNow: string;
    roomQrCode: string;
    confirmUpdateLive: string;
    photoOkPay: string;
    wrongPhotoStop: string;
  }
> = {
  en: {
    whatsappBtn: "WhatsApp Report",
    workDone: "Work Done",
    moneySpent: "Money Spent",
    healthScore: "Building Health",
    openProblems: "Open Problems",
    nextPayment: "Next Payment",
    openFullReport: "Open Full Report",
    readyToPay: "Ready to Pay",
    stoppedCheckPhoto: "STOPPED — Check Photo",
    floorProgressTitle: "Floor-by-Floor Progress",
    moneyChartTitle: "Planned vs. Actual Money (PKR)",
    siteStoreTitle: "Site Material Store & Workers",
    liveUpdatesTitle: "Live Site Updates & Approvals",
    walkInside: "Walk Inside (Man on Foot)",
    exitWalkMode: "Exit Walk Mode",
    workProgressLens: "Work Progress",
    cracksLens: "Find Cracks & Seepage",
    earthquakeLens: "Shaking preview",
    fixNow: "Fix Now",
    roomQrCode: "Room QR Code",
    confirmUpdateLive: "Confirm & Update Live",
    photoOkPay: "Photo OK! Pay Now",
    wrongPhotoStop: "Wrong Photo! Stop Payment",
  },
  ur: {
    whatsappBtn: "WhatsApp Report",
    workDone: "Kaam Mukammal",
    moneySpent: "Kharch Shuda Paisay",
    healthScore: "Imarat Ki Sehat",
    openProblems: "Masail / Rukawat",
    nextPayment: "Agli Qist (Payment)",
    openFullReport: "Mukammal Report",
    readyToPay: "Adaigi Tayar Hai",
    stoppedCheckPhoto: "RUKI HUI — Photo Check",
    floorProgressTitle: "Har Manzil Ka Kaam",
    moneyChartTitle: "Budget aur Asal Kharch (PKR)",
    siteStoreTitle: "Site Godam aur Mazdoor",
    liveUpdatesTitle: "Taaza Updates aur Manzoori",
    walkInside: "Andar Chalein (Paidal)",
    exitWalkMode: "Walk Band Karein",
    workProgressLens: "Kaam Ki Raftar",
    cracksLens: "Dararein aur Seelan",
    earthquakeLens: "Zalzala preview",
    fixNow: "Abhi Theek Karein",
    roomQrCode: "Kamray Ka QR Code",
    confirmUpdateLive: "Pakka Karein aur Bhejein",
    photoOkPay: "Photo Theek! Paisay Dein",
    wrongPhotoStop: "Ghalat Photo! Payment Rokein",
  },
};
