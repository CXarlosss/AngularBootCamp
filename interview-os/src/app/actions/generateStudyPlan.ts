"use server";

import { PrismaClient } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function generateStudyPlan() {
  try {
    const { userId } = await auth();
    if (!userId) {
      throw new Error("No estás autenticado.");
    }

    // 1. Obtener historial de feedback del usuario
    const interviewSets = await prisma.interviewSet.findMany({
      where: { userId },
      include: {
        questions: {
          include: {
            answer: {
              include: { feedback: true }
            }
          }
        }
      }
    });

    let totalStar = 0;
    let totalClarity = 0;
    let count = 0;
    let tagsList: string[] = [];
    let weaknesses: string[] = [];

    interviewSets.forEach(set => {
      set.questions.forEach(q => {
        if (q.answer?.feedback) {
          totalStar += q.answer.feedback.scoreStar;
          totalClarity += q.answer.feedback.scoreClarity;
          count++;
          
          const tags = q.answer.feedback.tags.split(",").map(t => t.trim());
          tagsList.push(...tags);
          
          if (q.answer.feedback.scoreStar < 7 || q.answer.feedback.scoreClarity < 7) {
            weaknesses.push(`Pregunta: "${q.text}" - Sugerencia IA: "${q.answer.feedback.suggestions}"`);
          }
        }
      });
    });

    if (count === 0) {
      return { error: "No tienes suficientes datos de práctica para generar un plan." };
    }

    const avgStar = (totalStar / count).toFixed(1);
    const avgClarity = (totalClarity / count).toFixed(1);

    // Contar tags más frecuentes (negativos o positivos) para dárselos a la IA
    const tagCounts = tagsList.reduce((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(e => e[0]);

    // 2. Llamar a Gemini para generar el plan
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY no configurada.");
    }

    const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    const prompt = `Eres un coach experto en entrevistas laborales.
Basado en el siguiente historial de desempeño de un candidato, genera un plan de estudio estructurado de 7 días.

Promedio en Estructura STAR: ${avgStar}/10
Promedio en Claridad: ${avgClarity}/10
Etiquetas recurrentes en su feedback: ${topTags.join(", ")}
Sugerencias previas de debilidades (muestras):
${weaknesses.slice(0, 5).join("\n")}

Genera un plan de 7 días. Cada día debe tener un título enfocado, un objetivo claro y 2 ejercicios prácticos accionables.`;

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            overview: { type: SchemaType.STRING },
            days: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  day: { type: SchemaType.NUMBER },
                  title: { type: SchemaType.STRING },
                  objective: { type: SchemaType.STRING },
                  exercises: {
                    type: SchemaType.ARRAY,
                    items: { type: SchemaType.STRING }
                  }
                },
                required: ["day", "title", "objective", "exercises"]
              }
            }
          },
          required: ["overview", "days"]
        }
      }
    });

    const result = await model.generateContent(prompt);
    const planJSON = result.response.text();

    // 3. Guardar el plan en la Base de Datos
    const studyPlan = await prisma.studyPlan.create({
      data: {
        userId,
        content: planJSON
      }
    });

    revalidatePath("/dashboard");
    return { success: true, planId: studyPlan.id };

  } catch (error: any) {
    console.error("Error al generar plan:", error);
    return { error: error.message || "Error al generar el plan de estudio." };
  }
}
