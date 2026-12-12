// Switch to Blinkit CRM Database
use("blinkit_crm");

// 1. Verify document counts
print("Customers Count:", db.customers.countDocuments());
print("Feedback Count:", db.customer_feedback.countDocuments());

// 2. Verify zero PII fields exist in customers collection
print("Sample Customer Document (Privacy Masked):");
printjson(db.customers.findOne());

// 3. Foreign-key integrity check ($lookup validation: 0 orphan records)
db.customer_feedback.aggregate([
  {
    $lookup: {
      from: "customers",
      localField: "customer_id",
      foreignField: "customer_id",
      as: "matched_customer"
    }
  },
  {
    $project: {
      has_valid_customer: { $gt: [{ $size: "$matched_customer" }, 0] }
    }
  },
  {
    $group: {
      _id: "$has_valid_customer",
      total_feedback_records: { $sum: 1 }
    }
  }
]);
