"use server";

import pdfParse from "pdf-parse";
import { auth, currentUser } from "@clerk/nextjs/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function processOnboarding(formData: FormData) {
  try {
    const { userId } = await auth();
    const user = await currentUser();
    
    if (!userId || !user) {
      return { error: "No estás autenticado." };
    }

    const file = formData.get("cv") as File;
    const jobDesc = formData.get("jobDesc") as string;
    const jobTitle = formData.get("jobTitle") as string || "Puesto de Prueba"; // Default or prompt later

    if (!file || !jobDesc) {
      return { error: "Faltan datos obligatorios (CV o Job Description)." };
    }

    if (file.type !== "application/pdf") {
      return { error: "El archivo debe ser un PDF válido." };
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const data = await pdfParse(buffer);
    const cvText = data.text.trim();

    if (!cvText) {
      return { error: "No se pudo extraer texto del PDF." };
    }

    // 1. Upsert User in DB
    const email = user.emailAddresses[0]?.emailAddress || `${userId}@placeholder.com`;
    await prisma.user.upsert({
      where: { id: userId },
      update: { cvText: cvText },
      create: {
        id: userId,
        email: email,
        name: user.firstName ? `${user.firstName} ${user.lastName || ''}` : "Usuario",
        cvText: cvText
      }
    });

    // 2. Extraer y Generar Preguntas usando Google Gemini API
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY no está configurada.");
    }
    const { GoogleGenerativeAI, SchemaType } = require("@google/generative-ai");
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    const prompt = `Eres un reclutador experto. Analiza el siguiente CV y la Oferta de Trabajo (Job Description).
Genera 5 preguntas de entrevista altamente contextualizadas. 
Asegúrate de incluir una mezcla de preguntas Técnicas, Comportamentales y Culturales.

CV del candidato:
${cvText.substring(0, 3000)}

Oferta de Trabajo:
${jobDesc.substring(0, 3000)}
`;

    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: SchemaType.OBJECT,
          properties: {
            jobTitle: { type: SchemaType.STRING },
            company: { type: SchemaType.STRING },
            questions: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  text: { type: SchemaType.STRING },
                  category: { type: SchemaType.STRING },
                  difficulty: { type: SchemaType.STRING }
                },
                required: ["text", "category", "difficulty"]
              }
            }
          },
          required: ["jobTitle", "company", "questions"]
        }
      }
    });

    const result = await model.generateContent(prompt);
    const parsedResponse = JSON.parse(result.response.text());

    const extractedJobTitle = parsedResponse.jobTitle || jobTitle;
    const extractedCompany = parsedResponse.company || "Empresa Desconocida";
    const generatedQuestions = parsedResponse.questions || [];

    // 3. Create InterviewSet
    const interviewSet = await prisma.interviewSet.create({
      data: {
        userId: userId,
        jobTitle: extractedJobTitle,
        company: extractedCompany,
        jobDesc: jobDesc,
      }
    });

    await prisma.question.createMany({
      data: generatedQuestions.map((q: any) => ({
        text: q.text,
        category: q.category,
        difficulty: q.difficulty,
        interviewSetId: interviewSet.id
      }))
    });

    return {
      success: true,
      message: "¡Análisis completado y preguntas generadas vía Gemini AI!",
      cvTextPreview: cvText.substring(0, 100) + "...",
      interviewSetId: interviewSet.id
    };

  } catch (error) {
    console.error("Error al procesar el archivo:", error);
    return { error: "Error interno al conectar con Gemini. Verifica tu API Key." };
  }
}
