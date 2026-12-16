# Assignment 1 - Hospital appointments: MongoDB basics and data preparation
**Utkarsh Umesh Ghodge | PGDM BDA, Section K | Roll no. 075050**  
**BDMA | Individual assignment | 16 December 2026**

## Objective and source
Create and validate a synthetic hospital administrative dataset, demonstrate MongoDB documents, relationships, data quality and basic queries. This is educational data originally generated with AI by the student; it is not actual health data or clinical advice. Original synthetic JSON files are included in [data/raw_dataset.zip](data/raw_dataset.zip). The exact generating prompt/seed was not available, so rules below describe observed structure and constraints, not an invented generation history. Raw files are the reproducible source.

A patient document is one registered person; an appointment document is one scheduled patient visit. Raw data: 15,030 patient documents / 60,040 appointment documents. Cleaned dataset: 15,000 patients registered 1 Jan-30 Dec 2025; 59,866 appointments 1 Jan-30 Jun 2026 (UTC). Ages 1-88 years. The synthetic records cover multiple Indian cities and five departments. Appointment statuses are Completed, Cancelled and No-Show. Fees in INR follow a fixed synthetic department schedule for completed visits; non-completed visits have zero fees. Prescriptions are synthetic nested arrays, not clinically validated.

## Data model
```mermaid
erDiagram
  PATIENTS ||--o{ APPOINTMENTS : "patient_id"
  APPOINTMENTS ||--o{ PRESCRIPTION_ITEMS : "embedded array"
```
`raw_patients` and `raw_appointments` preserve source documents; `patients` and `appointments` hold validated results. MongoDB `_id` is the physical ObjectId; meaningful unique IDs are `patient_id` / `appointment_id`. Because one patient may have many appointments, referencing avoids repeating demographics across visits. Prescriptions belong to one visit and are read with it; embedding permits atomic document reads and avoids a separate join. Doctor and department are attributes in this teaching model, rather than separate master data. A non-unique patient_id index supports lookup; uniqueness was verified with an audit, not enforced by this index.

## Data dictionary
| Collection / field | Clean BSON type | Meaning, unit, allowed values / missing policy |
|---|---|---|
| both: _id | ObjectId | Physical document identifier; required |
| patients: patient_id | string | Unique PAT-prefixed ID; required |
| full_name | string | Simulated patient name; required; masked in sample screenshots |
| age | int | Years, 0-120 validity rule; observed 1-88; required |
| gender | string | Female, Male, Other; required |
| blood_group | string or null | A+/-, B+/-, AB+/-, O+/- or unknown; null valid |
| city | string | Indian city name; required |
| insurance_provider | string or null | Provider name; null = no provider recorded; not necessarily confirmed uninsured |
| registered_date | date | UTC registration timestamp; required |
| appointments: appointment_id | string | Unique APT-prefixed ID; required |
| patient_id | string | Reference to patients.patient_id; required and must resolve |
| doctor_name | string | Simulated doctor label; required |
| department | string | Pediatrics, Cardiology, Orthopedics, General Medicine, Dermatology; required |
| visit_date | date | UTC visit timestamp; must be on/after registration |
| status | string | Completed, Cancelled, No-Show; required |
| consultation_fee_inr | int | INR, nonnegative; required |
| diagnosis_code | string or null | Simulated diagnosis code; present for Completed, null for non-completed; not verified clinically |
| prescriptions | array | Embedded items; empty array permitted, especially non-completed visits |
| prescriptions[].medicine_name | string | Simulated medicine label; required for item |
| prescriptions[].dosage_mg | int | Source-labelled dosage magnitude; positive, unit not clinically validated |
| prescriptions[].frequency_per_day | int | Positive count per day; not a treatment recommendation |
| prescriptions[].duration_days | int | Positive number of days; not a treatment recommendation |

## Cleaning and validation log
The transformations ran **server-side in MongoDB Atlas**, via aggregation pipelines and `$merge`; no external application cleaned the data. Compass shell separately reran the read-only checks and demonstrations and captured screenshots. Raw data was not updated or deleted.

| Issue | Raw/before | Clean/after | Decision |
|---|---:|---:|---|
| Patient documents | 15,030 | 15,000 | Remove 30 duplicate business IDs; exact copies excluding _id; keep first by _id |
| Appointment documents | 60,040 | 59,866 | Deduplicate 40 exact copies; exclude 134 invalid unique visits |
| Patient duplicate keys | 30 | 0 | Group by patient_id |
| Appointment duplicate keys | 40 | 0 | Group by appointment_id |
| String registration dates | 15,030 | 0 | Convert to BSON date; all parseable |
| String visit dates | 60,040 | 0 | Convert to BSON date; all parseable |
| Invalid/unparseable dates | 0 | 0 | No fabricated correction |
| String consultation fees | 120 | 0 | Strip rupee symbol, trim, convert to integer |
| Negative numeric fees | 45 | 0 | Replace using observed fixed fee schedule and visit status, not zero arbitrarily |
| Appointment status variants | 180 | 0 | Normalize casing, whitespace, spelling; check contradictions |
| Orphan appointments | 35 | 0 | Exclude from clean; leave raw untouched |
| Visits before registration | 20 | 0 | Exclude, cannot infer correct date |
| Status vs diagnosis conflicts (unique, after orphan/date filters) | 79 | 0 | Exclude; do not invent status or diagnosis |
| Null blood group | 465 | 463 | Retained unknown; two duplicates removed |
| Null insurance provider | 2,990 | 2,980 | Retained null; ten duplicates removed |
| Out-of-range age | 0 | 0 | No correction required |
| Missing required patient/appointment fields | 0 | 0 expected | Mandatory fields verified raw; retained records preserve these |
| Invalid embedded items (missing medicine label or nonpositive numeric values) | Not fully checked raw | 0 | Structural check on clean only; no clinical validation |

The raw source has 30 duplicate patient IDs and 40 duplicate appointment IDs, with no conflicting duplicate values for the audited fields. The appointment exclusions are mutually exclusive under ordered validation:
60,040 - 40 - 35 - 20 - 79 = **59,866**. Fee schedule inferred from the consistent positive fee by department: Pediatrics 600, Cardiology 800, Orthopedics 700, General Medicine 500, Dermatology 650; non-completed 0. All 45 negative fees were retained with corrected fee values. A direct string conversion initially failed for 60 rupee-prefixed fee values; stripping the symbol resolved these. Status normalization does not justify guessing contradictions: a Completed visit with no diagnosis or non-completed visit with diagnosis is set aside in the raw collection. For all retained records, linked patients exist and visits follow registration.

## Basic and relationship-aware queries
| Query | Demonstration and observed result |
|---|---|
| Q1 | find age >=65; project IDs, ages and cities, sort descending, limit 5: all five returned age 88 |
| Q2 | count Completed Cardiology: **9,785** |
| Q3 | dot notation filter inside prescriptions array for frequency_per_day=2; three example completed records returned |
| Q4 | $lookup maps appointment patient_id to demographics, $unwind then project city and age; three sample matches |
| Q5 | Completed 49,230; Cancelled 6,441; No-Show 4,195; sum 59,866. Total fees INR 31,978,100 (synthetic) |
| Q6 | sample patient and appointment with one embedded item; names excluded for presentation |

Sample documents are in screenshots 15 and 16. Queries use projection to avoid displaying patient/doctor names in examples. Counts and totals are educational data only, not operational hospital performance.

## Reproduce
1. In MongoDB Compass, create `hospital_db` in a fresh cluster or use an isolated database. Create `raw_patients` and `raw_appointments`, then Add Data > Import JSON using the two files extracted from `data/raw_dataset.zip` into `data/`. These original JSON arrays have no _id; MongoDB assigns ObjectIds. Do not re-import into the existing populated collections. The source files contain exact duplicate business documents so generated ObjectId order does not change the counts.
2. Create empty `patients` and `appointments` collections (script also creates these if absent).
3. Open mongosh in Compass. Run `scripts/01_clean.js` in a fresh database, followed by `scripts/02_validate.js` and `scripts/03_queries.js`. You can paste each script into mongosh or use `load("absolute/path/to/script.js")` in standalone mongosh. Never share login details. The scripts target the named database; if using a different database, change the database constant in all scripts. Rerun only with the same raw input; for changed raw source use a fresh isolated database.
4. Verify expected counts and screenshots. For fresh imports, samples without explicit sorting may differ; aggregate counts should reconcile. Preserve the raw data; don't delete discrepancies.
5. No Atlas URI, credentials or .env file is included. The raw JSON is synthetic and is compressed in `data/raw_dataset.zip` for reproduction.

## Evidence index
01 overview; 02 exact counts; 03 duplicates; 04 fees/type/range; 05 BSON dates; 06-07 status variants and standardized results; 08 nulls; 09 broken references; 10 chronology; 11 filter/projection/sort/limit; 12 filtered count; 13 nested filter; 14 lookup; 15-16 sample documents; 17-18 scope/totals; 19 embedded-item validity. All 19 are genuine Compass captures of the live database. The screenshots were captured after Atlas cleaning, with before/after evidence generated by querying preserved raw and cleaned collections; they are not fabricated screenshots of the initial writes. Exact cleaning pipelines are in the script.

## Limitations and AI disclosure
Data is AI-generated for the assignment. The exact source generation prompt/seed is unavailable; original raw data files permit reproducible cleaning. The model demonstrates data integrity and syntax, not clinical plausibility, patient care decisions, or empirical conclusions. Fields labelled dosage may contain semantic unit issues; preserve source values and do not use them as medical guidance. A status conflict is deliberately excluded rather than guessed, and null blood group/insurance is retained. AI assistance: data validation, MongoDB aggregation pipelines, result verification and documentation.

Source: [BDMA assignment requirements](https://adityadua.com/BDMA/assignments.html#assignment1).


