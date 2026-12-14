# Blinkit Customer Relationship Management (CRM) Analysis — MongoDB Atlas

**Course:** Big Data & Database Management Systems (BDMA / DBMS Assignment 2)  
**Company:** Blinkit  
**Department:** Customer Relationship Management (CRM)  
**Database Engine:** MongoDB Atlas (Cloud NoSQL) & MongoDB Compass  

---

## 1. Dataset Source, Synthetic Disclosure & Privacy Governance
* **Source:** Kaggle — *Blinkit Sales Dataset* (`akxiit/blinkit-sales-dataset`), shared for academic and data analytics projects.
* **Synthetic Data Disclosure:** This dataset is **synthetic (simulated)** for educational use and does **not** represent official internal Blinkit company records.
* **Privacy-by-Design (PII Masking):** Personal Identifiable Information (`customer_name`, `email`, `phone`, `address`) was excluded during CSV import into MongoDB Atlas so zero personal details exist in the database or repository.
* **AI Assistance Disclosure:** AI assistance was used to structure MongoDB aggregation pipelines, verify statistical calculations, and format technical documentation; all database operations and outputs were executed and validated directly by the author in MongoDB Atlas/Compass.

---

## 2. Database Schema & Data Dictionary (`blinkit_crm`)
The two collections share a **One-to-Many (`1:N`)** relationship via `customer_id` (2,172 unique customers submitted 5,000 feedback records, with **0 orphan records**).

### Collection 1: `customers` (2,500 Documents)
| Field | Type | Description |
| :--- | :--- | :--- |
| `customer_id` | `Int32` | Unique customer identifier (Primary Key) |
| `area` | `String` | City / locality name |
| `pincode` | `Int32` | Postal code |
| `registration_date` | `ISODate` | Account registration date (`2023-03-16` to `2024-11-04`) |
| `customer_segment` | `String` | CRM segment (`Regular`: 639, `Premium`: 633, `New`: 628, `Inactive`: 600) |
| `total_orders` | `Int32` | Cumulative orders placed (`1` to `20`, Avg: `10.49`) |
| `avg_order_value` | `Double` | Average order spend in INR (`₹200.43` to `₹1,999.83`, Avg: `₹1,102.38`) |

### Collection 2: `customer_feedback` (5,000 Documents)
| Field | Type | Description |
| :--- | :--- | :--- |
| `feedback_id` | `Int32` | Unique feedback identifier (Primary Key) |
| `order_id` | `Int64` | Associated order identifier |
| `customer_id` | `Int32` | Foreign key referencing `customers.customer_id` |
| `rating` | `Int32` | Star rating (`1` to `5`, Avg: `3.34`) |
| `feedback_text` | `String` | Review comment |
| `feedback_category` | `String` | `Delivery` (1,271), `Customer Service` (1,266), `Product Quality` (1,250), `App Experience` (1,213) |
| `sentiment` | `String` | `Neutral` (1,738), `Negative` (1,642), `Positive` (1,620) |
| `feedback_date` | `ISODate` | Feedback submission date (`2023-03-16` to `2024-11-04`) |

---

## 3. Business Problem 1: Customer Satisfaction & Negative Feedback Drivers
**Problem Statement:** *Which feedback categories have the highest negative feedback rate, and how can Blinkit improve customer satisfaction?*

### Verified MongoDB Results (Queries `BP1-Q1` to `BP1-Q4`)
| Feedback Category | Total Reviews | Negative Reviews | Negative Rate (%) | Severe 1–2★ Rate (%) | Avg Rating |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Product Quality** | 1,250 | 432 | **34.56%** | 21.52% | **3.32** |
| **Customer Service** | 1,266 | 417 | **32.94%** | 21.09% | 3.37 |
| **App Experience** | 1,213 | 388 | **31.99%** | 21.76% | 3.36 |
| **Delivery** | 1,271 | 405 | **31.86%** | **21.87%** | 3.33 |

* **Top Specific Complaints:** *"Product was damaged during delivery"* (`55` cases in Product Quality) and *"Delivery was late and I was unhappy"* (`53` cases in Product Quality).
* **Monthly Spike:** Overall negative feedback rate averaged **32.84%** (`1,642 / 5,000`), peaking in **September 2023 (`37.02%`)** and **May 2023 (`36.46%`)** among full months.
* **Recommendations:**
  1. **Dark-Store Packaging & Cold-Chain Audits:** Deploy cushioned, tamper-evident packaging for fragile/fresh SKUs to eliminate transit damage.
  2. **Instant Photo-Based Self-Serve Refunds:** Automate instant wallet credits for damaged/missing items to reduce Customer Service escalation delays.

---

## 4. Business Problem 2: Customer Value, Engagement & Retention
**Problem Statement:** *Which customer segments have the highest customer value or engagement, and how can Blinkit improve customer retention?*

### Verified MongoDB Results (Queries `BP2-Q1` to `BP2-Q4`)
| Customer Segment | Customers | Total Orders | Avg Orders | Avg AOV (₹) | Total Est. Revenue (₹) | Avg CLV (₹) | Feedback Participation (%) | Negative Rate (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **New** | 628 | 6,829 | **10.87** | **₹1,116.64** | **₹76,79,432.62** | **₹12,228.40** | 84.39% | 32.49% |
| **Regular** | 639 | 6,598 | 10.33 | ₹1,089.47 | ₹71,58,658.67 | ₹11,202.91 | **89.83%** | **31.44%** |
| **Inactive** | 600 | 6,350 | 10.58 | ₹1,102.15 | ₹71,07,041.74 | ₹11,845.07 | 86.33% | 33.28% |
| **Premium** | 633 | 6,452 | 10.19 | ₹1,101.47 | ₹70,81,961.18 | ₹11,187.93 | 86.89% | **34.23%** |

* **Key Findings:**
  * **New Customers Lead Revenue (`₹76.79 Lakhs`):** Highest order frequency (`10.87`) and highest AOV (`₹1,116.64`).
  * **Regular Customers Lead Engagement (`89.83%`):** Highest feedback participation and lowest complaint rate (`31.44%`).
  * **Premium Churn Risk (`34.23%` Negative Rate):** Premium buyers exhibit the highest dissatisfaction rate despite high expectations.
  * **High-Value Lapsed Opportunity:** `600` Inactive users represent `₹71.07 Lakhs` in historical spend, including **`58` VIP lapsed buyers** (`>= 15` orders & `>= ₹1,500` AOV) worth **`₹18.34 Lakhs`**.
  * **Silent Customers:** `328` customers (`₹40.52 Lakhs` combined revenue) have never submitted feedback.
* **Recommendations:**
  1. **Targeted Win-Back Vouchers for High-Value Inactive Users:** Deploy ₹150 comeback credits to the `58` high-spend Inactive customers (`₹18.34L` recoverable pool).
  2. **VIP Priority Escalation for Premium Tier:** Auto-route any Premium review <= 3 stars to a dedicated priority resolution desk within 10 minutes.
  3. **Milestone Loyalty Nudges for New Users:** Offer 5th-order cashback rewards to convert high-spending `New` users into `Regular` or `Premium` tiers.

---

## 5. Limitations
1. **Synthetic Data Uniformity:** Simulated data produces evenly balanced segment sizes and metrics compared to skewed real-world retail distributions.
2. **Pre-Aggregated Customer Order Fields:** `total_orders` and `avg_order_value` are summary fields; exact order recency (days since last purchase) requires joining the departmental `orders` collection in the group project.
3. **Structured Feedback Templates:** `feedback_text` relies on standardized phrases rather than free-form customer prose.

---

## 6. How to Reproduce (Import & Execution Order)
1. Import `blinkit_customers.csv` (excluding PII fields) into `blinkit_crm.customers` and `blinkit_customer_feedback.csv` into `blinkit_crm.customer_feedback` via MongoDB Compass or `mongoimport`.
2. Execute scripts sequentially in `mongosh`: `01_validation_and_indexes.js` → `02_business_problem_1_satisfaction.js` → `03_business_problem_2_retention.js`.
3. Ensure `.env` (containing `MONGO_URI`) is listed in `.gitignore` and never committed.

---

## 7. Repository Structure
* `queries/01_validation_and_indexes.js` — Collection counts, PII-masking verification, and `$lookup` referential integrity check.
* `queries/02_business_problem_1_satisfaction.js` — 4 MongoDB aggregation pipelines analyzing negative feedback rates, top complaints, 1–2 star severity, and monthly trends.
* `queries/03_business_problem_2_retention.js` — 4 MongoDB aggregation pipelines analyzing segment revenue/CLV, `$lookup` feedback participation, silent users, and high-value churn targets.
* `screenshots/` — Step-by-step visual verification of MongoDB Atlas setup, Compass import, data validation, and all 8 aggregation outputs.
