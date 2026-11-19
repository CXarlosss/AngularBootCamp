"use server";

import { PrismaClient } from "@prisma/client";
import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

const prisma = new PrismaClient();

export async function submitAnswer({ questionId, text }: { questionId: string, text: string }) {
  try {
    const { userId } = await auth();
    if (!userId) {
      throw new Error("No estás autenticado.");
    }

    // Guardar la respuesta
    const answer = await prisma.answer.create({
      data: {
        questionId: questionId,
        text: text,
      }
    });

    // 3. Generar Feedback real basado en la rúbrica STAR usando Gemini API
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY no está configurada.");
    }
    const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Obtenemos la pregunta original
    const question = await prisma.question.findUnique({ where: { id: questionId } });
    
    const prompt = `Eres un evaluador experto de entrevistas conductuales y técnicas.
Evalúa la siguiente respuesta de entrevista utilizando la metodología STAR (Situación, Tarea, Acción, Resultado).
Pregunta original: "${question?.text || "Desconocida"}"
Respuesta del candidato: "${text}"

Devuelve un análisis estructurado con:
1. Una puntuación del 1 al 10 en "Estructura STAR" (¿Siguió la estructura lógica?).
2. Una puntuación del 1 al 10 en "Claridad" (¿Fue conciso y fácil de entender?).
3. Sugerencias detalladas y accionables de mejora (¿Qué faltó? ¿Cómo podría haber sido mejor?).
4. Hasta 3 etiquetas (tags) cortas (ej. "Mejora-Metricas", "Estructura-Ok", "Vago").
`;

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            scoreStar: { type: SchemaType.NUMBER },
            scoreClarity: { type: SchemaType.NUMBER },
            suggestions: { type: SchemaType.STRING },
            tags: { type: SchemaType.STRING }
          },
          required: ["scoreStar", "scoreClarity", "suggestions", "tags"]
        }
      }
    });

    const result = await model.generateContent(prompt);
    const feedbackData = JSON.parse(result.response.text());
    
    await prisma.feedback.create({
      data: {
        answerId: answer.id,
        scoreStar: feedbackData.scoreStar || 5,
        scoreClarity: feedbackData.scoreClarity || 5,
        suggestions: feedbackData.suggestions || "No se pudo generar sugerencia.",
        tags: feedbackData.tags || "SinTags"
      }
    });

    revalidatePath(`/practice`);
    return { success: true, answerId: answer.id };

  } catch (error) {
    console.error("Error al guardar respuesta:", error);
    throw new Error("Error interno al guardar la respuesta.");
  }
}
