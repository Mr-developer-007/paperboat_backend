import mongoose, { Schema } from "mongoose";

const QandASchema = new Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },
    answer: {
      type: String,
      required: true,
      trim: true, 
    },
    details:{
        type: String,
      
    }
  },
  { timestamps: true }
);

export const QandA = mongoose.model("QandA", QandASchema); 