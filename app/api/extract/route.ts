import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { processSyllabus } from "@/lib/syllabus/process";
import { checkSyllabusInput } from "@/lib/syllabus/input-check";

interface RequestBody {
  text: string;
  startDate: string;
  endDate: string;
  dueWeekday: number; // 0 = Sunday … 6 = Saturday
  dueTime: string; // "HH:MM"
}

export async function POST(req: NextRequest) {
  let body: RequestBody;
  try {
    body = (await req.json()) as RequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { text, startDate, endDate, dueWeekday, dueTime } = body;

  if (
    typeof text !== "string" ||
    typeof startDate !== "string" ||
    typeof endDate !== "string"
  ) {
    return NextResponse.json(
      { error: "text, startDate and endDate must be strings" },
      { status: 400 }
    );
  }

  if (!text || !startDate || !endDate) {
    return NextResponse.json(
      { error: "text, startDate and endDate are required" },
      { status: 400 }
    );
  }

  const inputError = checkSyllabusInput({ text, startDate, endDate });
  if (inputError) {
    return NextResponse.json({ error: inputError }, { status: 400 });
  }

  try {
    const result = await processSyllabus(text, {
      startDate,
      endDate,
      dueWeekday: dueWeekday ?? 0,
      dueTime: dueTime ?? "23:59",
    });
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unexpected error during extraction";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
