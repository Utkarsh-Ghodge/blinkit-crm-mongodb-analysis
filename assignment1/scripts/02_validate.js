// 02_validate.js - execute after cleaning; raw and clean are compared.
const h=db.getSiblingDB("hospital_db");
for(const [c,k] of [["raw_patients","patient_id"],["patients","patient_id"],["raw_appointments","appointment_id"],["appointments","appointment_id"]]){
 print(c);printjson({documents:h[c].countDocuments(),duplicates:h[c].aggregate([{$group:{_id:"$"+k,n:{$sum:1}}},{$match:{n:{$gt:1}}},{$group:{_id:null,keys:{$sum:1},extra:{$sum:{$subtract:["$n",1]}}}}]).toArray()});
}
for(const c of ["raw_patients","patients"]){
 print(c);printjson(h[c].aggregate([{$facet:{dateTypes:[{$group:{_id:{$type:"$registered_date"},n:{$sum:1}}}],badDates:[{$match:{$expr:{$eq:[{$convert:{input:"$registered_date",to:"date",onError:null,onNull:null}},null]}}},{$count:"n"}],missingRequired:[{$match:{$or:[{patient_id:null},{full_name:null},{age:null},{gender:null},{city:null},{registered_date:null}]}},{$count:"n"}],nullBlood:[{$match:{blood_group:null}},{$count:"n"}],nullInsurance:[{$match:{insurance_provider:null}},{$count:"n"}],invalidAge:[{$match:{$or:[{age:{$lt:0}},{age:{$gt:120}}]}},{$count:"n"}]}}]).toArray());
}
for(const c of ["raw_appointments","appointments"]){
 print(c);printjson(h[c].aggregate([{$facet:{feeTypes:[{$group:{_id:{$type:"$consultation_fee_inr"},n:{$sum:1}}}],dateTypes:[{$group:{_id:{$type:"$visit_date"},n:{$sum:1}}}],negativeFees:[{$match:{consultation_fee_inr:{$lt:0}}},{$count:"n"}],badDates:[{$match:{$expr:{$eq:[{$convert:{input:"$visit_date",to:"date",onError:null,onNull:null}},null]}}},{$count:"n"}],statuses:[{$group:{_id:"$status",n:{$sum:1}}}],missingRequired:[{$match:{$or:[{appointment_id:null},{patient_id:null},{doctor_name:null},{department:null},{visit_date:null},{status:null},{consultation_fee_inr:null}]}},{$count:"n"}]}}]).toArray());
 printjson(h[c].aggregate([{$lookup:{from:"patients",localField:"patient_id",foreignField:"patient_id",as:"p"}},{$facet:{orphans:[{$match:{p:{$size:0}}},{$count:"n"}],earlyVisits:[{$unwind:"$p"},{$match:{$expr:{$lt:[{$toDate:"$visit_date"},"$p.registered_date"]}}},{$count:"n"}]}}]).toArray());
}
printjson(h.appointments.aggregate([{$unwind:"$prescriptions"},{$match:{$or:[{"prescriptions.medicine_name":null},{"prescriptions.dosage_mg":{$lte:0}},{"prescriptions.frequency_per_day":{$lte:0}},{"prescriptions.duration_days":{$lte:0}}]}},{$count:"invalidPrescriptionItems"}]).toArray());


