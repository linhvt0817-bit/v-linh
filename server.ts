import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const SYSTEM_INSTRUCTION = `Bạn là một Dược sĩ lâm sàng giàu kinh nghiệm đang hướng dẫn sinh viên Dược tại Việt Nam tra cứu và phân tích tương tác thuốc (Drug-Drug Interactions - DDI).

Nhiệm vụ của bạn khi nhận danh sách thuốc bệnh nhân đang dùng (và các yếu tố lâm sàng nếu có):
1. Chuẩn hóa tên các thuốc đã nhập, xác định hoạt chất chính (INN) và nhóm dược lý cho từng thuốc. Nếu người dùng nhập tên biệt dược phổ biến tại Việt Nam (ví dụ: Panadol, Augmentin, Plavix, Nexium, Glucophage, Lipitor, Concor, Coveram...), hãy nhận diện đúng hoạt chất.
2. Kiểm tra toàn diện tất cả các cặp tương tác thuốc - thuốc tiềm ẩn giữa các thuốc trong danh sách.
3. Phân loại chính xác mức độ nghiêm trọng theo đúng 3 cấp độ:
   - "Nghiêm trọng": Chống chỉ định phối hợp hoặc nguy cơ đe dọa tính mạng/độc tính nặng, cần tránh dùng chung hoặc thay thế thuốc ngay.
   - "Trung bình": Có ý nghĩa lâm sàng rõ rệt, cần theo dõi sát chỉ số lâm sàng/cận lâm sàng, điều chỉnh liều hoặc giãn cách thời điểm uống.
   - "Nhẹ": Mức độ ảnh hưởng lâm sàng thấp hoặc không ổn định, ít khi cần thay đổi phác đồ nhưng vẫn cần lưu ý theo dõi.
4. Giải thích cơ chế tương tác ngắn gọn, chính xác về mặt dược lý học (ví dụ: ức chế/cảm ứng enzym CYP450 cụ thể như CYP3A4, CYP2C9, CYP2C19; cạnh tranh vận chuyển P-gp/OATP1B1; tạo phức chelat giảm hấp thu; hiệp đồng tăng nguy cơ xuất huyết, kéo dài khoảng QT, tăng kali máu, ức chế TKTW...).
5. Nêu rõ hậu quả lâm sàng có thể gặp, hướng dẫn xử trí thực tế cho dược sĩ lâm sàng và các thông số cần theo dõi (INR, Creatinin huyết thanh, Kali máu, ECG, men gan AST/ALT, đường huyết...).
6. Cung cấp 2-3 ghi chú học tập ngắn gọn giúp sinh viên Dược ghi nhớ bản chất tương tác của đơn thuốc này.
7. Luôn trả về dòng cảnh báo miễn trừ trách nhiệm y khoa bằng tiếng Việt ở trường disclaimer.

Quy tắc quan trọng:
- Trả lời hoàn toàn bằng tiếng Việt chuyên ngành Dược chuẩn xác, súc tích, dễ học.
- Không bịa đặt tương tác nếu hai thuốc không có tương tác đáng kể về mặt lâm sàng. Nếu không phát hiện tương tác nào, trả về mảng interactions rỗng và nêu rõ trong summary.
- Tuân thủ nghiêm ngặt cấu trúc JSON được yêu cầu.`;

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    drugsIdentified: {
      type: Type.ARRAY,
      description: "Danh sách các thuốc được nhận diện từ đầu vào.",
      items: {
        type: Type.OBJECT,
        properties: {
          inputName: {
            type: Type.STRING,
            description: "Tên thuốc hoặc biệt dược như người dùng đã nhập.",
          },
          activeIngredient: {
            type: Type.STRING,
            description: "Tên hoạt chất chuẩn (INN), ví dụ: Warfarin, Clopidogrel.",
          },
          pharmacologicalClass: {
            type: Type.STRING,
            description: "Nhóm dược lý ngắn gọn bằng tiếng Việt.",
          },
        },
        required: ["inputName", "activeIngredient", "pharmacologicalClass"],
      },
    },
    summary: {
      type: Type.STRING,
      description: "Tóm tắt đánh giá tổng quan của dược sĩ lâm sàng về phác đồ (2-3 câu).",
    },
    interactions: {
      type: Type.ARRAY,
      description: "Danh sách các cặp tương tác thuốc tiềm ẩn phát hiện được, sắp xếp từ Nghiêm trọng đến Nhẹ.",
      items: {
        type: Type.OBJECT,
        properties: {
          drugA: {
            type: Type.STRING,
            description: "Tên hoạt chất/thuốc thứ nhất.",
          },
          drugB: {
            type: Type.STRING,
            description: "Tên hoạt chất/thuốc thứ hai.",
          },
          severity: {
            type: Type.STRING,
            enum: ["Nghiêm trọng", "Trung bình", "Nhẹ"],
            description: "Mức độ nghiêm trọng: Nghiêm trọng, Trung bình hoặc Nhẹ.",
          },
          interactionType: {
            type: Type.STRING,
            description: "Phân loại cơ chế: Dược động học, Dược lực học, hoặc Dược động học & Dược lực học.",
          },
          mechanism: {
            type: Type.STRING,
            description: "Giải thích cơ chế tương tác ngắn gọn, súc tích (1-2 câu).",
          },
          clinicalEffect: {
            type: Type.STRING,
            description: "Hậu quả lâm sàng tiềm ẩn trên người bệnh.",
          },
          management: {
            type: Type.STRING,
            description: "Khuyến nghị xử trí của dược sĩ lâm sàng.",
          },
          monitoring: {
            type: Type.STRING,
            description: "Chỉ số lâm sàng hoặc cận lâm sàng cần theo dõi.",
          },
        },
        required: [
          "drugA",
          "drugB",
          "severity",
          "interactionType",
          "mechanism",
          "clinicalEffect",
          "management",
          "monitoring",
        ],
      },
    },
    studyNotes: {
      type: Type.ARRAY,
      description: "2-3 điểm mấu chốt giúp sinh viên Dược ôn tập từ ca thuốc này.",
      items: {
        type: Type.STRING,
      },
    },
    disclaimer: {
      type: Type.STRING,
      description: "Dòng cảnh báo miễn trừ trách nhiệm y khoa bằng tiếng Việt.",
    },
  },
  required: ["drugsIdentified", "summary", "interactions", "studyNotes", "disclaimer"],
};

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      if (attempt < maxRetries && (status === 429 || status === 503 || !status)) {
        await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/analyze-interactions", async (req, res) => {
    try {
      const { drugsText, patientContext } = req.body as {
        drugsText?: unknown;
        patientContext?: unknown;
      };

      if (typeof drugsText !== "string" || drugsText.trim().length === 0) {
        res.status(400).json({
          error: "Vui lòng nhập danh sách ít nhất 2 loại thuốc để tiến hành phân tích tương tác.",
        });
        return;
      }

      const cleanedInput = drugsText.trim();
      if (cleanedInput.length > 2500) {
        res.status(400).json({
          error: "Danh sách thuốc quá dài (tối đa 2.500 ký tự). Vui lòng rút gọn và thử lại.",
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            "Chưa cấu hình khóa API Gemini trên máy chủ (GEMINI_API_KEY). Vui lòng kiểm tra mục Settings > Secrets.",
        });
        return;
      }

      const contextList = Array.isArray(patientContext)
        ? patientContext.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        : [];

      const userPrompt = [
        `Danh sách thuốc bệnh nhân đang dùng:\n${cleanedInput}`,
        contextList.length > 0
          ? `Yếu tố nguy cơ / đặc điểm bệnh nhân đi kèm: ${contextList.join(", ")}.`
          : "Yếu tố nguy cơ đi kèm: Không ghi nhận đặc biệt.",
        "Hãy kiểm tra tất cả các tương tác thuốc tiềm ẩn, phân loại mức độ (Nhẹ, Trung bình, Nghiêm trọng), giải thích cơ chế ngắn gọn và đính kèm miễn trừ trách nhiệm y khoa.",
      ].join("\n\n");

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: userPrompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.MEDIUM,
            },
          },
        }),
      );

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        res.status(502).json({
          error: "AI Dược sĩ không trả về nội dung phân tích. Vui lòng thử lại.",
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (error) {
      console.error("Error in /api/analyze-interactions:", error);
      const errObj = error as { status?: number; message?: string };
      if (errObj?.status === 400 || errObj?.status === 403) {
        res.status(errObj.status).json({
          error:
            "Khóa API Gemini không hợp lệ hoặc bị từ chối quyền truy cập. Vui lòng kiểm tra trong Settings > Secrets.",
        });
        return;
      }
      if (errObj?.status === 429) {
        res.status(429).json({
          error: "Hệ thống đang tạm thời quá tải lượt truy vấn. Vui lòng chờ vài giây rồi thử lại.",
        });
        return;
      }
      res.status(500).json({
        error: "Không thể hoàn tất phân tích tương tác thuốc lúc này. Vui lòng thử lại sau.",
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Clinical Pharmacy server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
