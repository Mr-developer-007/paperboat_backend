import type { NextFunction, Request, Response } from "express";
import { Contact } from "../../model/ContactModel";
import { GoogleGenAI } from "@google/genai";
import mongoose from "mongoose";
import { QandA } from "../../model/Questions.model";



export const getcontact = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 25, 100);

    const read = req.query.read;

    const filter: any = {};

    if (read) {
      filter.read = read === "true";
    }

    const skip = (page - 1) * limit;

    const [contacts, total] = await Promise.all([
      Contact.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Contact.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "Contacts fetched successfully",
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPrevPage: page > 1,
      },
      data: contacts,
    });

  } catch (error) {
    next(error);
  }
};



export const markContactRead = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const contact = await Contact.findByIdAndUpdate(
      id,{ read: true });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: "Contact not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Contact marked as read",
      data: contact,
    });

  } catch (error) {
    next(error);
  }
};


const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const generateQandA = async (req: Request,res: Response) => {
  try {
    const { language = "Hindi" } = req.body;

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: `
        Generate exactly 20 unique India General Knowledge questions.

        Language: ${language}

        Topics:
        - Indian History
        - Indian Geography 
        - Indian Constitution
        - Indian Polity
        - Indian Economy
        - Indian Culture
        - Indian Science
        - Indian Personalities
        - National Parks
        - Indian Awards

        Requirements:
        1. Questions must be factually accurate.
        2. Every question must have one correct answer.
        3. Answer must be short and direct.
        4. Details must explain the answer in depth.
        5. No duplicate questions.
        6. Generate exactly 20 questions.

        Return JSON in this format:
        {
          "questions": [
            {
              "question": "Question",
              "answer": "Answer",
              "details": "Detailed explanation"
            }
          ]
        }
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            questions: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  question: { type: "STRING" },
                  answer: { type: "STRING" },
                  details: { type: "STRING" },
                },
                required: ["question", "answer", "details"],
              },
            },
          },
          required: ["questions"],
        },
      },
    });



    const result = JSON.parse(response.text || "{}");

    if (
      !Array.isArray(result.questions) ||
      result.questions.length !== 20
    ) {
      return res.status(400).json({
        success: false,
        message: "AI did not generate exactly 20 questions",
      });
    }

    const questions = result.questions.map((item: any) => ({
      question: String(item.question || "").trim(),
      answer: String(item.answer || "").trim(),
      details: String(item.details || "").trim(),
    }));

    if (
      questions.some(
        (q: any) => !q.question || !q.answer || !q.details
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Generated questions contain empty fields",
      });
    }

    // Delete old questions and insert new questions
    await QandA.deleteMany({});

    const savedQuestions = await QandA.insertMany(questions);

    return res.status(201).json({
      success: true,
      message: "Old questions deleted and 20 new questions saved successfully",
      total: savedQuestions.length,
      data: savedQuestions,
    });

  } catch (error: any) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message || "Question generation failed",
    });
  }
};
  



