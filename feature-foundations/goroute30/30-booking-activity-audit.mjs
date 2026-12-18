const feature = {
  id: "booking-activity-audit",
  name: "Booking activity audit",
  domain: "governance",
  description: "Validate booking activity events, actor references, and timestamps.",
  requiredFields: ["eventId", "bookingId", "eventType", "createdAt"],
  repository: "GoRoute",
  version: 1
};

function validateFeatureRecord(record) {
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    return {
      valid: false,
      errors: ["Record must be a non-null object."]
    };
  }

  const errors = [];

  for (const field of feature.requiredFields) {
    if (
      record[field] === undefined ||
      record[field] === null ||
      record[field] === ""
    ) {
      errors.push("Missing required field: " + field);
    }
  }

  if (record.amount !== undefined &&
      (!Number.isFinite(record.amount) || record.amount < 0)) {
    errors.push("amount must be a non-negative number.");
  }

  if (record.distanceKm !== undefined &&
      (!Number.isFinite(record.distanceKm) || record.distanceKm < 0)) {
    errors.push("distanceKm must be a non-negative number.");
  }

  if (record.createdAt !== undefined &&
      Number.isNaN(Date.parse(record.createdAt))) {
    errors.push("createdAt must be a valid date.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

function summarizeFeature(records) {
  const items = Array.isArray(records) ? records : [];
  const validCount = items.filter(
    item => validateFeatureRecord(item).valid
  ).length;

  return {
    feature: feature.id,
    total: items.length,
    valid: validCount,
    invalid: items.length - validCount
  };
}

export { feature, validateFeatureRecord, summarizeFeature };
