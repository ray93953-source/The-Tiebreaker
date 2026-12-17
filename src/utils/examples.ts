export interface DecisionPreset {
  id: string;
  label: string;
  subtitle: string;
  prompt: string;
  options: string[];
  context: string;
}

export const DECISION_PRESETS: DecisionPreset[] = [
  {
    id: "career-startup",
    label: "Startup VP Offer vs. Big Tech",
    subtitle: "Weighing higher base stability against early equity and scope",
    prompt:
      "Should I leave my Senior Director role at an established public tech company to become VP of Product at a 35-person Series A startup?",
    options: ["Join Series A Startup as VP", "Stay at Public Tech Company"],
    context:
      "I have 18 months of cash runway, two school-age kids, and want to reach a C-level role within 5 years without burning out.",
  },
  {
    id: "buy-vs-rent",
    label: "Buy a Home vs. Keep Renting",
    subtitle: "Comparing down-payment liquidity, mortgage rates, and flexibility",
    prompt:
      "Should I buy a 3-bedroom townhouse right now with a 6.4% mortgage or continue renting a similar apartment and invest the down payment in index funds?",
    options: ["Buy Townhouse Now", "Rent & Invest Down Payment"],
    context:
      "Planning to stay in this city for 4 to 6 years. Monthly mortgage + HOA would be about $950 higher than current rent.",
  },
  {
    id: "build-vs-buy",
    label: "Build Custom Tool vs. Buy SaaS",
    subtitle: "Evaluating engineering bandwidth, lock-in, and time to market",
    prompt:
      "Should our 12-person engineering team build an internal billing and entitlement engine from scratch, adopt a managed SaaS billing platform, or run an open-source self-hosted stack?",
    options: [
      "Adopt Managed SaaS Billing",
      "Build Custom In-House",
      "Self-Host Open Source",
    ],
    context:
      "We are launching usage-based enterprise pricing next quarter and cannot delay our core product roadmap by more than 4 weeks.",
  },
  {
    id: "hybrid-vs-ev",
    label: "Plug-In Hybrid vs. Full Electric EV",
    subtitle: "Daily commuting savings versus road-trip charging convenience",
    prompt:
      "Should my next family car be a plug-in hybrid SUV or a full battery-electric SUV?",
    options: ["Full Electric SUV", "Plug-In Hybrid SUV"],
    context:
      "Daily commute is 28 miles round trip with a home garage for Level 2 charging, plus 4 long interstate road trips per year in winter.",
  },
];
