export function assessSeverity(signals) {
  if (!signals || typeof signals !== "object") {
    throw new Error("Invalid incident signals");
  }

  let score = 0;

  if (Number(signals.impactForce) >= 80) {
    score += 30;
  } else if (Number(signals.impactForce) >= 50) {
    score += 15;
  }

  if (Number(signals.suddenDeceleration) >= 80) {
    score += 25;
  } else if (Number(signals.suddenDeceleration) >= 50) {
    score += 15;
  }

  if (signals.suddenStop) {
    score += 10;
  }

  if (Number(signals.orientationChange) >= 80) {
    score += 25;
  } else if (Number(signals.orientationChange) >= 50) {
    score += 15;
  }

  if (signals.airbagTriggered) {
    score += 20;
  }

  if (score >= 75) {
    return {
      severity: "Critical",
      score: score,
      confidence: 94,
      reason: "Multiple high-impact crash signals detected."
    };
  }

  if (score >= 45) {
    return {
      severity: "Moderate",
      score: score,
      confidence: 82,
      reason: "Several accident signals require attention."
    };
  }

  return {
    severity: "Minor",
    score: score,
    confidence: 70,
    reason: "Low-impact signals detected."
  };
}