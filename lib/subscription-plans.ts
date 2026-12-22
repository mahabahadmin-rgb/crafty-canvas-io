/**
 * Single source of truth for subscription plan prices. The dashboard renders
 * these and the server re-derives the price from the plan name, so a client
 * can never choose its own amount.
 */
export type SubscriptionScope = "individual" | "business";

export const SUBSCRIPTION_PLANS = [
  { key: "basic", title: "أساسية", priceSar: { individual: 0, business: 0 } },
  { key: "pro", title: "احترافية", priceSar: { individual: 500, business: 5000 } },
  { key: "elite", title: "نخبة", priceSar: { individual: 1200, business: 12000 } },
] as const;

export function subscriptionPlanTitle(title: string) {
  return `الباقة ${title}`;
}

export function subscriptionPlanPrice(planName: string, scope: SubscriptionScope): number | null {
  const normalized = planName.trim();
  const plan = SUBSCRIPTION_PLANS.find((candidate) => normalized === subscriptionPlanTitle(candidate.title) || normalized === candidate.title);
  return plan ? plan.priceSar[scope] : null;
}
