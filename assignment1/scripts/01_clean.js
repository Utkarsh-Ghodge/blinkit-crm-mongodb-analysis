// Assignment 1. Run only against a database with the two original raw collections.
// No raw data is changed. Targets must be empty on first run; rerun is safe for unchanged raw data.
const h=db.getSiblingDB("hospital_db");
for(const c of ["patients","appointments"]) if(!h.getCollectionNames().includes(c)) h.createCollection(c);
printjson({rawPatients:h.raw_patients.countDocuments(),rawAppointments:h.raw_appointments.countDocuments()});
h.raw_patients.aggregate([
  {
    "$sort": {
      "_id": 1
    }
  },
  {
    "$group": {
      "_id": "$patient_id",
      "doc": {
        "$first": "$$ROOT"
      }
    }
  },
  {
    "$replaceRoot": {
      "newRoot": "$doc"
    }
  },
  {
    "$set": {
      "registered_date": {
        "$convert": {
          "input": "$registered_date",
          "to": "date",
          "onError": null,
          "onNull": null
        }
      }
    }
  },
  {
    "$merge": {
      "into": "patients",
      "on": "_id",
      "whenMatched": "replace",
      "whenNotMatched": "insert"
    }
  }
]).toArray();
h.patients.createIndex({patient_id:1});
const audit=[
  {
    "$sort": {
      "_id": 1
    }
  },
  {
    "$group": {
      "_id": "$appointment_id",
      "doc": {
        "$first": "$$ROOT"
      }
    }
  },
  {
    "$replaceRoot": {
      "newRoot": "$doc"
    }
  },
  {
    "$set": {
      "visit_date": {
        "$convert": {
          "input": "$visit_date",
          "to": "date",
          "onError": null,
          "onNull": null
        }
      },
      "status": {
        "$switch": {
          "branches": [
            {
              "case": {
                "$in": [
                  {
                    "$toLower": {
                      "$trim": {
                        "input": "$status"
                      }
                    }
                  },
                  [
                    "completed",
                    "complted"
                  ]
                ]
              },
              "then": "Completed"
            },
            {
              "case": {
                "$eq": [
                  {
                    "$toLower": {
                      "$trim": {
                        "input": "$status"
                      }
                    }
                  },
                  "cancelled"
                ]
              },
              "then": "Cancelled"
            },
            {
              "case": {
                "$in": [
                  {
                    "$toLower": {
                      "$trim": {
                        "input": "$status"
                      }
                    }
                  },
                  [
                    "no show",
                    "no-show"
                  ]
                ]
              },
              "then": "No-Show"
            }
          ],
          "default": "Unknown"
        }
      },
      "fee_parsed": {
        "$convert": {
          "input": {
            "$trim": {
              "input": {
                "$replaceAll": {
                  "input": {
                    "$toString": "$consultation_fee_inr"
                  },
                  "find": "?",
                  "replacement": ""
                }
              }
            }
          },
          "to": "int",
          "onError": null,
          "onNull": null
        }
      }
    }
  },
  {
    "$lookup": {
      "from": "patients",
      "localField": "patient_id",
      "foreignField": "patient_id",
      "as": "patient"
    }
  },
  {
    "$set": {
      "expected_fee": {
        "$cond": [
          {
            "$eq": [
              "$status",
              "Completed"
            ]
          },
          {
            "$switch": {
              "branches": [
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Pediatrics"
                    ]
                  },
                  "then": 600
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Cardiology"
                    ]
                  },
                  "then": 800
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Orthopedics"
                    ]
                  },
                  "then": 700
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "General Medicine"
                    ]
                  },
                  "then": 500
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Dermatology"
                    ]
                  },
                  "then": 650
                }
              ],
              "default": null
            }
          },
          0
        ]
      },
      "registered": {
        "$arrayElemAt": [
          "$patient.registered_date",
          0
        ]
      }
    }
  },
  {
    "$set": {
      "reason": {
        "$switch": {
          "branches": [
            {
              "case": {
                "$eq": [
                  {
                    "$size": "$patient"
                  },
                  0
                ]
              },
              "then": "orphan patient"
            },
            {
              "case": {
                "$eq": [
                  "$visit_date",
                  null
                ]
              },
              "then": "invalid date"
            },
            {
              "case": {
                "$lt": [
                  "$visit_date",
                  "$registered"
                ]
              },
              "then": "pre-registration visit"
            },
            {
              "case": {
                "$or": [
                  {
                    "$eq": [
                      "$status",
                      "Unknown"
                    ]
                  },
                  {
                    "$ne": [
                      {
                        "$eq": [
                          "$status",
                          "Completed"
                        ]
                      },
                      {
                        "$ne": [
                          {
                            "$ifNull": [
                              "$diagnosis_code",
                              null
                            ]
                          },
                          null
                        ]
                      }
                    ]
                  }
                ]
              },
              "then": "status/diagnosis conflict"
            },
            {
              "case": {
                "$eq": [
                  "$expected_fee",
                  null
                ]
              },
              "then": "unknown fee schedule"
            },
            {
              "case": {
                "$and": [
                  {
                    "$ne": [
                      "$fee_parsed",
                      null
                    ]
                  },
                  {
                    "$gte": [
                      "$fee_parsed",
                      0
                    ]
                  },
                  {
                    "$ne": [
                      "$fee_parsed",
                      "$expected_fee"
                    ]
                  }
                ]
              },
              "then": "fee/status conflict"
            }
          ],
          "default": "retain"
        }
      }
    }
  }
];
printjson(h.raw_appointments.aggregate([...audit,{$group:{_id:"$reason",count:{$sum:1}}}]).toArray());
h.raw_appointments.aggregate([
  {
    "$sort": {
      "_id": 1
    }
  },
  {
    "$group": {
      "_id": "$appointment_id",
      "doc": {
        "$first": "$$ROOT"
      }
    }
  },
  {
    "$replaceRoot": {
      "newRoot": "$doc"
    }
  },
  {
    "$set": {
      "visit_date": {
        "$convert": {
          "input": "$visit_date",
          "to": "date",
          "onError": null,
          "onNull": null
        }
      },
      "status": {
        "$switch": {
          "branches": [
            {
              "case": {
                "$in": [
                  {
                    "$toLower": {
                      "$trim": {
                        "input": "$status"
                      }
                    }
                  },
                  [
                    "completed",
                    "complted"
                  ]
                ]
              },
              "then": "Completed"
            },
            {
              "case": {
                "$eq": [
                  {
                    "$toLower": {
                      "$trim": {
                        "input": "$status"
                      }
                    }
                  },
                  "cancelled"
                ]
              },
              "then": "Cancelled"
            },
            {
              "case": {
                "$in": [
                  {
                    "$toLower": {
                      "$trim": {
                        "input": "$status"
                      }
                    }
                  },
                  [
                    "no show",
                    "no-show"
                  ]
                ]
              },
              "then": "No-Show"
            }
          ],
          "default": "Unknown"
        }
      },
      "fee_parsed": {
        "$convert": {
          "input": {
            "$trim": {
              "input": {
                "$replaceAll": {
                  "input": {
                    "$toString": "$consultation_fee_inr"
                  },
                  "find": "?",
                  "replacement": ""
                }
              }
            }
          },
          "to": "int",
          "onError": null,
          "onNull": null
        }
      }
    }
  },
  {
    "$lookup": {
      "from": "patients",
      "localField": "patient_id",
      "foreignField": "patient_id",
      "as": "patient"
    }
  },
  {
    "$set": {
      "expected_fee": {
        "$cond": [
          {
            "$eq": [
              "$status",
              "Completed"
            ]
          },
          {
            "$switch": {
              "branches": [
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Pediatrics"
                    ]
                  },
                  "then": 600
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Cardiology"
                    ]
                  },
                  "then": 800
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Orthopedics"
                    ]
                  },
                  "then": 700
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "General Medicine"
                    ]
                  },
                  "then": 500
                },
                {
                  "case": {
                    "$eq": [
                      "$department",
                      "Dermatology"
                    ]
                  },
                  "then": 650
                }
              ],
              "default": null
            }
          },
          0
        ]
      },
      "registered": {
        "$arrayElemAt": [
          "$patient.registered_date",
          0
        ]
      }
    }
  },
  {
    "$set": {
      "reason": {
        "$switch": {
          "branches": [
            {
              "case": {
                "$eq": [
                  {
                    "$size": "$patient"
                  },
                  0
                ]
              },
              "then": "orphan patient"
            },
            {
              "case": {
                "$eq": [
                  "$visit_date",
                  null
                ]
              },
              "then": "invalid date"
            },
            {
              "case": {
                "$lt": [
                  "$visit_date",
                  "$registered"
                ]
              },
              "then": "pre-registration visit"
            },
            {
              "case": {
                "$or": [
                  {
                    "$eq": [
                      "$status",
                      "Unknown"
                    ]
                  },
                  {
                    "$ne": [
                      {
                        "$eq": [
                          "$status",
                          "Completed"
                        ]
                      },
                      {
                        "$ne": [
                          {
                            "$ifNull": [
                              "$diagnosis_code",
                              null
                            ]
                          },
                          null
                        ]
                      }
                    ]
                  }
                ]
              },
              "then": "status/diagnosis conflict"
            },
            {
              "case": {
                "$eq": [
                  "$expected_fee",
                  null
                ]
              },
              "then": "unknown fee schedule"
            },
            {
              "case": {
                "$and": [
                  {
                    "$ne": [
                      "$fee_parsed",
                      null
                    ]
                  },
                  {
                    "$gte": [
                      "$fee_parsed",
                      0
                    ]
                  },
                  {
                    "$ne": [
                      "$fee_parsed",
                      "$expected_fee"
                    ]
                  }
                ]
              },
              "then": "fee/status conflict"
            }
          ],
          "default": "retain"
        }
      }
    }
  },
  {
    "$match": {
      "reason": "retain"
    }
  },
  {
    "$set": {
      "consultation_fee_inr": {
        "$cond": [
          {
            "$or": [
              {
                "$eq": [
                  "$fee_parsed",
                  null
                ]
              },
              {
                "$lt": [
                  "$fee_parsed",
                  0
                ]
              }
            ]
          },
          "$expected_fee",
          "$fee_parsed"
        ]
      }
    }
  },
  {
    "$unset": [
      "fee_parsed",
      "expected_fee",
      "patient",
      "registered",
      "reason"
    ]
  },
  {
    "$merge": {
      "into": "appointments",
      "on": "_id",
      "whenMatched": "replace",
      "whenNotMatched": "insert"
    }
  }
]).toArray();
printjson({patients:h.patients.countDocuments(),appointments:h.appointments.countDocuments()});


