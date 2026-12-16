// 03_queries.js - runnable demonstrations; IDs in output may differ on fresh imports.
const h=db.getSiblingDB("hospital_db");
print("Q1 Filter, projection, sort, limit");
printjson(h.patients.find({age:{$gte:65}},{_id:0,patient_id:1,age:1,city:1}).sort({age:-1,patient_id:1}).limit(5).toArray());
print("Q2 Filtered count: Cardiology completed");
print(h.appointments.countDocuments({department:"Cardiology",status:"Completed"}));
print("Q3 Embedded field");
printjson(h.appointments.find({"prescriptions.frequency_per_day":2},{_id:0,appointment_id:1,status:1}).limit(3).toArray());
print("Q4 Reference lookup");
printjson(h.appointments.aggregate([{$match:{status:"Completed"}},{$limit:3},{$lookup:{from:"patients",localField:"patient_id",foreignField:"patient_id",as:"p"}},{$unwind:"$p"},{$project:{_id:0,appointment_id:1,department:1,city:"$p.city",age:"$p.age"}}]).toArray());
print("Q5 Count per status, total fees");
printjson(h.appointments.aggregate([{$group:{_id:"$status",n:{$sum:1},fees:{$sum:"$consultation_fee_inr"}}},{$sort:{n:-1}}]).toArray());
print("Q6 Sample patient and embedded appointment");
printjson(h.patients.findOne({},{_id:0,full_name:0}));
printjson(h.appointments.findOne({"prescriptions.0":{$exists:true}},{_id:0,appointment_id:1,patient_id:1,department:1,visit_date:1,status:1,consultation_fee_inr:1,prescriptions:{$slice:1}}));


