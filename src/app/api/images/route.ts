import { NextResponse } from "next/server";
import { saveImage } from "@/lib/content";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const sectionPath = formData.get("sectionPath");

    if (!(file instanceof File)) {
      return NextResponse.json({ message: "Файл изображения не найден." }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ message: "Можно загружать только изображения." }, { status: 400 });
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json({ message: "Размер изображения должен быть до 8 МБ." }, { status: 400 });
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const url = await saveImage(typeof sectionPath === "string" ? sectionPath : undefined, file.name, bytes);

    return NextResponse.json({ url });
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Не удалось загрузить изображение." },
      { status: 400 }
    );
  }
}
