use("blinkit_crm");

// BP2-Q1: Customer Segment Revenue & Feedback Engagement ($lookup Join)
db.customers.aggregate([
  {
    $lookup: {
      from: "customer_feedback",
      localField: "customer_id",
      foreignField: "customer_id",
      as: "feedback_list"
    }
  },
  {
    $project: {
      customer_id: 1,
      customer_segment: 1,
      total_orders: 1,
      avg_order_value: 1,
      est_revenue: { $multiply: ["$total_orders", "$avg_order_value"] },
      feedback_count: { $size: "$feedback_list" },
      negative_fb_count: {
        $size: {
          $filter: {
            input: "$feedback_list",
            as: "fb",
            cond: { $eq: ["$$fb.sentiment", "Negative"] }
          }
        }
      }
    }
  },
  {
    $group: {
      _id: "$customer_segment",
      total_customers: { $sum: 1 },
      total_orders: { $sum: "$total_orders" },
      avg_orders_per_cust: { $avg: "$total_orders" },
      avg_order_value: { $avg: "$avg_order_value" },
      total_est_revenue: { $sum: "$est_revenue" },
      avg_clv_est: { $avg: "$est_revenue" },
      customers_with_feedback: { $sum: { $cond: [{ $gt: ["$feedback_count", 0] }, 1, 0] } },
      total_feedback_submitted: { $sum: "$feedback_count" },
      total_negative_feedback: { $sum: "$negative_fb_count" }
    }
  },
  {
    $project: {
      _id: 0,
      customer_segment: "$_id",
      total_customers: 1,
      total_orders: 1,
      avg_orders_per_cust: { $round: ["$avg_orders_per_cust", 2] },
      avg_order_value: { $round: ["$avg_order_value", 2] },
      total_est_revenue: { $round: ["$total_est_revenue", 2] },
      avg_clv_est: { $round: ["$avg_clv_est", 2] },
      fb_participation_pct: {
        $round: [{ $multiply: [{ $divide: ["$customers_with_feedback", "$total_customers"] }, 100] }, 2]
      },
      neg_fb_rate_pct: {
        $round: [{ $multiply: [{ $divide: ["$total_negative_feedback", "$total_feedback_submitted"] }, 100] }, 2]
      }
    }
  },
  { $sort: { total_est_revenue: -1 } }
]);

// BP2-Q2: Pure Segment Revenue & Order Value Breakdown
db.customers.aggregate([
  {
    $group: {
      _id: "$customer_segment",
      total_customers: { $sum: 1 },
      total_orders: { $sum: "$total_orders" },
      avg_orders: { $avg: "$total_orders" },
      avg_order_value: { $avg: "$avg_order_value" },
      total_est_revenue: { $sum: { $multiply: ["$total_orders", "$avg_order_value"] } }
    }
  },
  {
    $project: {
      _id: 0,
      customer_segment: "$_id",
      total_customers: 1,
      total_orders: 1,
      avg_orders: { $round: ["$avg_orders", 2] },
      avg_order_value: { $round: ["$avg_order_value", 2] },
      total_est_revenue: { $round: ["$total_est_revenue", 2] },
      avg_clv_est: { $round: [{ $divide: ["$total_est_revenue", "$total_customers"] }, 2] }
    }
  },
  { $sort: { total_est_revenue: -1 } }
]);

// BP2-Q3: Silent Customers (Zero Feedback Submitted) At-Risk Revenue by Segment
db.customers.aggregate([
  {
    $lookup: {
      from: "customer_feedback",
      localField: "customer_id",
      foreignField: "customer_id",
      as: "reviews"
    }
  },
  { $match: { reviews: { $size: 0 } } },
  {
    $group: {
      _id: "$customer_segment",
      silent_customers: { $sum: 1 },
      avg_orders: { $avg: "$total_orders" },
      total_at_risk_revenue: { $sum: { $multiply: ["$total_orders", "$avg_order_value"] } }
    }
  },
  {
    $project: {
      _id: 0,
      customer_segment: "$_id",
      silent_customers: 1,
      avg_orders: { $round: ["$avg_orders", 2] },
      total_at_risk_revenue: { $round: ["$total_at_risk_revenue", 2] }
    }
  },
  { $sort: { total_at_risk_revenue: -1 } }
]);

// BP2-Q4: High-Value Churn Win-Back Target List (Inactive, >=15 Orders, >=1500 AOV)
db.customers.aggregate([
  {
    $match: {
      customer_segment: "Inactive",
      total_orders: { $gte: 15 },
      avg_order_value: { $gte: 1500 }
    }
  },
  {
    $project: {
      _id: 0,
      customer_id: 1,
      area: 1,
      pincode: 1,
      total_orders: 1,
      avg_order_value: 1,
      est_lifetime_spend: { $round: [{ $multiply: ["$total_orders", "$avg_order_value"] }, 2] }
    }
  },
  { $sort: { est_lifetime_spend: -1 } },
  { $limit: 8 }
]);
