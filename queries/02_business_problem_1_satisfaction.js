use("blinkit_crm");

// BP1-Q1: Negative Feedback Rate & Average Rating by Category
db.customer_feedback.aggregate([
  {
    $group: {
      _id: "$feedback_category",
      total_feedback: { $sum: 1 },
      negative_count: { $sum: { $cond: [{ $eq: ["$sentiment", "Negative"] }, 1, 0] } },
      neutral_count: { $sum: { $cond: [{ $eq: ["$sentiment", "Neutral"] }, 1, 0] } },
      positive_count: { $sum: { $cond: [{ $eq: ["$sentiment", "Positive"] }, 1, 0] } },
      avg_rating: { $avg: "$rating" }
    }
  },
  {
    $project: {
      _id: 0,
      feedback_category: "$_id",
      total_feedback: 1,
      negative_count: 1,
      neutral_count: 1,
      positive_count: 1,
      negative_rate_pct: {
        $round: [{ $multiply: [{ $divide: ["$negative_count", "$total_feedback"] }, 100] }, 2]
      },
      avg_rating: { $round: ["$avg_rating", 2] }
    }
  },
  { $sort: { negative_rate_pct: -1 } }
]);

// BP1-Q2: Top Specific Complaint Reasons Inside Negative Feedback
db.customer_feedback.aggregate([
  { $match: { sentiment: "Negative" } },
  {
    $group: {
      _id: { category: "$feedback_category", complaint: "$feedback_text" },
      complaint_count: { $sum: 1 },
      avg_rating: { $avg: "$rating" }
    }
  },
  {
    $project: {
      _id: 0,
      feedback_category: "$_id.category",
      complaint_reason: "$_id.complaint",
      complaint_count: 1,
      avg_rating: { $round: ["$avg_rating", 2] }
    }
  },
  { $sort: { complaint_count: -1 } },
  { $limit: 8 }
]);

// BP1-Q3: Severe Dissatisfaction (1-Star & 2-Star Ratings) by Category
db.customer_feedback.aggregate([
  {
    $group: {
      _id: "$feedback_category",
      total_reviews: { $sum: 1 },
      one_star: { $sum: { $cond: [{ $eq: ["$rating", 1] }, 1, 0] } },
      two_star: { $sum: { $cond: [{ $eq: ["$rating", 2] }, 1, 0] } },
      three_star: { $sum: { $cond: [{ $eq: ["$rating", 3] }, 1, 0] } },
      four_star: { $sum: { $cond: [{ $eq: ["$rating", 4] }, 1, 0] } },
      five_star: { $sum: { $cond: [{ $eq: ["$rating", 5] }, 1, 0] } }
    }
  },
  {
    $project: {
      _id: 0,
      feedback_category: "$_id",
      total_reviews: 1,
      one_star: 1,
      two_star: 1,
      severe_low_rating_pct: {
        $round: [
          { $multiply: [{ $divide: [{ $add: ["$one_star", "$two_star"] }, "$total_reviews"] }, 100] },
          2
        ]
      }
    }
  },
  { $sort: { severe_low_rating_pct: -1 } }
]);

// BP1-Q4: Monthly Trend of Negative Feedback Rate
db.customer_feedback.aggregate([
  {
    $group: {
      _id: { $dateToString: { format: "%Y-%m", date: "$feedback_date" } },
      total_reviews: { $sum: 1 },
      negative_reviews: { $sum: { $cond: [{ $eq: ["$sentiment", "Negative"] }, 1, 0] } }
    }
  },
  {
    $project: {
      _id: 0,
      year_month: "$_id",
      total_reviews: 1,
      negative_reviews: 1,
      negative_rate_pct: {
        $round: [{ $multiply: [{ $divide: ["$negative_reviews", "$total_reviews"] }, 100] }, 2]
      }
    }
  },
  { $sort: { negative_rate_pct: -1 } },
  { $limit: 6 }
]);
