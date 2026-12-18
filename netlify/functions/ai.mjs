const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};

const reply = (status, data) => new Response(JSON.stringify(data), {
  status,
  headers
});

function extractJson(text) {
  const cleaned = String(text || "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  try { return JSON.parse(cleaned); } catch {}
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) {
    try { return JSON.parse(cleaned.slice(first, last + 1)); } catch {}
  }
  throw new Error("AI không trả về JSON hợp lệ. Hãy thử lại với ít câu hỏi hơn.");
}

function normalizeQuestions(input) {
  const raw = Array.isArray(input?.questions) ? input.questions : [];
  return raw.map((q) => ({
    text: String(q?.text || q?.question || "").trim(),
    options: Array.isArray(q?.options) ? q.options.map(x => String(x ?? "").trim()) : [],
    correct: Number(q?.correct),
    explanation: String(q?.explanation || ""),
    topic: String(q?.topic || "")
  })).filter(q =>
    q.text &&
    q.options.length === 4 &&
    q.options.every(Boolean) &&
    Number.isInteger(q.correct) &&
    q.correct >= 0 && q.correct <= 3
  );
}

export default async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

  const apiKey = process.env.AI_API_KEY;
  const baseUrl = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env.AI_MODEL || "gpt-4o-mini";

  if (request.method === "GET") {
    return reply(200, {
      configured: Boolean(apiKey),
      message: apiKey
        ? `Đã cấu hình khóa AI. Model: ${model}`
        : "Chưa cấu hình AI_API_KEY trong Netlify → Site configuration → Environment variables."
    });
  }
  if (request.method !== "POST") return reply(405, { error: "Method not allowed" });
  if (!apiKey) return reply(503, {
    error: "Thiếu AI_API_KEY. Vào Netlify → Site configuration → Environment variables, thêm AI_API_KEY rồi Deploy lại."
  });

  try {
    const body = await request.json();
    let messages;
    const isQuiz = body.task === "generate_quiz";

    if (isQuiz) {
      const content = String(body.content || "").trim().slice(0, 45000);
      if (content.length < 100) return reply(400, { error: "Tài liệu quá ngắn. Hãy cung cấp ít nhất 100 ký tự văn bản." });
      const count = Math.min(50, Math.max(1, Number(body.count) || 10));
      messages = [
        {
          role: "system",
          content: `Bạn là chuyên gia biên soạn đề trắc nghiệm tiếng Việt. Chỉ sử dụng thông tin có trong tài liệu, không tự bịa. Tạo câu hỏi rõ ràng, không trùng lặp. Mỗi câu có đúng 4 lựa chọn và duy nhất một đáp án đúng. Trả về DUY NHẤT JSON hợp lệ, không markdown, theo cấu trúc: {"questions":[{"text":"Nội dung câu hỏi","options":["A","B","C","D"],"correct":0,"explanation":"Giải thích","topic":"Chủ đề"}]}. correct là số nguyên 0,1,2,3 tương ứng vị trí đáp án.`
        },
        {
          role: "user",
          content: `Tạo tối đa ${count} câu hỏi (ưu tiên đủ số lượng nếu tài liệu có đủ thông tin). Môn học: ${body.subject || "Tổng hợp"}. Độ khó: ${body.difficulty || "Hỗn hợp"}. Loại: ${body.type || "Một đáp án đúng"}. ${body.explanations === false ? "Giải thích ngắn." : "Giải thích đáp án dễ hiểu."}\n\nNỘI DUNG TÀI LIỆU:\n${content}`
        }
      ];
    } else {
      const incoming = Array.isArray(body.messages) ? body.messages.slice(-16) : [];
      if (!incoming.length) return reply(400, { error: "Chưa có nội dung câu hỏi gửi tới AI." });
      messages = [
        {
          role: "system",
          content: "Bạn là AI gia sư học tập. Trả lời bằng tiếng Việt, chính xác, thân thiện, dễ hiểu. Giải thích từng bước và dùng ví dụ khi hữu ích. Không bịa thông tin; nếu thiếu dữ kiện hãy nói rõ."
        },
        ...incoming.filter(m => ["user", "assistant"].includes(m.role))
          .map(m => ({ role: m.role, content: String(m.content || "").slice(0, 7000) }))
      ];
    }

    const payload = {
      model,
      messages,
      temperature: isQuiz ? 0.2 : 0.6,
      ...(isQuiz ? { response_format: { type: "json_object" } } : {})
    };

    let upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    let upstreamData = await upstream.json().catch(() => ({}));

    // Some OpenAI-compatible providers/models do not implement JSON response_format.
    if (!upstream.ok && isQuiz && (upstream.status === 400 || upstream.status === 422)) {
      delete payload.response_format;
      upstream = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      upstreamData = await upstream.json().catch(() => ({}));
    }

    if (!upstream.ok) {
      const detail = upstreamData?.error?.message || upstreamData?.message || `Nhà cung cấp AI trả về HTTP ${upstream.status}.`;
      return reply(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502, {
        error: `Lỗi từ dịch vụ AI: ${detail}`
      });
    }

    const content = upstreamData?.choices?.[0]?.message?.content;
    if (!content) return reply(502, { error: "Nhà cung cấp AI không trả về nội dung. Hãy kiểm tra model và API key." });

    if (isQuiz) {
      const parsed = extractJson(content);
      const questions = normalizeQuestions(parsed);
      if (!questions.length) return reply(502, {
        error: "AI đã phản hồi nhưng định dạng câu hỏi không hợp lệ. Hãy thử giảm số câu hoặc đổi model."
      });
      return reply(200, { questions });
    }
    return reply(200, { reply: String(content) });
  } catch (error) {
    return reply(500, { error: error?.message || "Lỗi máy chủ khi xử lý yêu cầu AI." });
  }
};
