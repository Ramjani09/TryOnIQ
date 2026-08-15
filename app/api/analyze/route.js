import { clothes } from "@/lib/data";
import { analyzeWithGemini } from "@/lib/gemini";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const image = body?.image;
    const customApiKey = request.headers.get("x-gemini-key") || body?.customApiKey || undefined;

    const hints = {
      skinTone: body?.skinTone || "warm",
      bodyType: body?.bodyType || "rectangle",
      style: body?.style || "casual",
    };

    const catalog = clothes.map((item) => ({
      id: item.id,
      name: item.name,
      pair: item.pair,
      color: item.color,
      style: item.style,
      skinTones: item.skinTones,
      bodyTypes: item.bodyTypes,
    }));

    const analysis = await analyzeWithGemini({
      image,
      hints,
      catalog,
      customApiKey,
    });
    return Response.json(analysis);
  } catch (error) {
    return Response.json(
      { error: error.message || "Could not analyze the photo." },
      { status: error.status || 500 }
    );
  }
}
